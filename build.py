"""Yayın sürümünü üretir: verileri çeker, hazır JSON dosyalarına yazar ve site/ klasörünü kurar.

GitHub Actions bunu saatlik çalıştırır. Bir sembol alınamazsa yayındaki son gerçek veri korunur;
uydurma (simülasyon) veri hiçbir zaman yazılmaz.
Kullanım: python3 build.py [--onceki https://.../] [--hizli]
"""

import argparse
import json
import re
import shutil
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import fundamentals as fa
import market_data as md
from analysis import analyze_series, generate_macro_summary

KOK = Path(__file__).resolve().parent
SITE = KOK / "site"
BIST = """AEFES AKBNK ALARK ARCLK ASELS ASTOR BIMAS CCOLA DOAS EKGYO ENKAI EREGL FROTO GARAN GUBRF HALKB
ISCTR KCHOL KRDMD MGROS OYAKC PETKM PGSUS SAHOL SASA SISE SOKM TAVHL TCELL THYAO TOASO TTKOM TUPRS ULKER
VAKBN VESTL YKBNK""".split()
BILANCO_YENILE_SN = 20 * 3600


def dosya(sembol):
    return re.sub(r"[^A-Z0-9]", "_", sembol.upper())


def semboller():
    liste = [x["symbol"] for x in md.OVERVIEW_SYMBOLS + md.WATCHLIST_STOCKS]
    return list(dict.fromkeys(liste + [k + ".IS" for k in BIST]))


def onceki_oku(adres, yol):
    if not adres:
        return None
    try:
        with urllib.request.urlopen(adres.rstrip("/") + "/data/" + yol, timeout=15) as y:
            return json.load(y)
    except (OSError, ValueError):
        return None


def yaz(yol, veri):
    hedef = SITE / "data" / yol
    hedef.parent.mkdir(parents=True, exist_ok=True)
    hedef.write_text(json.dumps(veri, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def fiyat(sembol, simdi):
    """Tek istekle iki yıllık veri çeker; bütün zaman aralıklarını ondan üretir."""
    ham = md._fetch_yahoo_json(sembol, range_key="2y", timeout=12)
    seri = md._parse_yahoo_result(sembol, ham)
    tum = seri["candles"]
    grafikler = {}
    for aralik, (_, adet) in md.ALLOWED_RANGES.items():
        s = dict(seri, candles=tum[-adet:], full_candles=tum)
        grafikler[aralik] = {
            **{k: s[k] for k in ("meta", "source", "price", "prev_close", "change", "change_pct",
                                 "market_state", "exchange", "candles")},
            "updated_at": simdi, "range": aralik, "analysis": analyze_series(s),
        }
    ozet = dict(md._summarize_item(seri), updated_at=simdi)
    gecmis = fa.yahoo(sembol, {"chart": {"result": [ham]}})
    return {"ozet": ozet, "grafik": grafikler, "gecmis": gecmis}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--onceki", default="", help="Yayındaki sitenin adresi (yedek veri için)")
    ap.add_argument("--hizli", action="store_true", help="Yalnızca birkaç sembolle dene")
    a = ap.parse_args()
    simdi = datetime.now(ZoneInfo("Europe/Istanbul")).strftime("%d.%m.%Y %H:%M")
    if SITE.exists():
        shutil.rmtree(SITE)
    shutil.copytree(KOK / "static", SITE)
    liste = semboller()[:14] if a.hizli else semboller()

    def al(s):
        for deneme in range(2):
            try:
                return s, fiyat(s, simdi), None
            except md.SymbolNotFound as h:
                return s, None, h
            except Exception as h:  # tek sembol bütün yayını durdurmasın
                hata = h
                time.sleep(3)
        return s, None, hata

    with ThreadPoolExecutor(max_workers=3) as havuz:
        sonuc = list(havuz.map(al, liste))
    yeni = sum(1 for _, v, _ in sonuc if v)
    print("Yenilenen: %d / %d" % (yeni, len(liste)))
    if not yeni:
        print("Hiç veri alınamadı; yayındaki site olduğu gibi kalacak. Son hata:", sonuc[-1][2])
        sys.exit(1)

    ozetler, eski = {}, []
    for s, v, hata in sonuc:
        ad = dosya(s)
        if v is None:
            print("  alınamadı:", s, hata)
            v = onceki_oku(a.onceki, "price/%s.json" % ad)
            if v is None:
                continue
            eski.append("%s (%s)" % (v["ozet"]["name"], v["ozet"]["updated_at"]))
        yaz("price/%s.json" % ad, v)
        ozetler[s] = v["ozet"]

    def bilanco_al(s):
        ad, once = dosya(s), onceki_oku(a.onceki, "fundamentals/%s.json" % dosya(s))
        if not once or time.time() - once.get("alindi", 0) > BILANCO_YENILE_SN:
            try:
                once = dict(fa.bilanco(s), alindi=int(time.time()))
            except Exception as h:
                print("  bilanço alınamadı:", s, h)
        if once:
            yaz("fundamentals/%s.json" % ad, once)
        return bool(once)

    hisse = [s for s in ozetler if s.endswith(".IS") and not s.startswith("X")]
    with ThreadPoolExecutor(max_workers=3) as havuz:
        print("Bilanço: %d / %d" % (sum(havuz.map(bilanco_al, hisse)), len(hisse)))

    kartlar = [ozetler[x["symbol"]] for x in md.OVERVIEW_SYMBOLS if x["symbol"] in ozetler]
    izleme = [ozetler[x["symbol"]] for x in md.WATCHLIST_STOCKS if x["symbol"] in ozetler]
    # Yıldızlanan diğer hisseler de izleme listesinde bulunabilsin
    diger = [ozetler[s] for s in ozetler if ozetler[s] not in kartlar + izleme]
    yaz("overview.json", {
        "categories": md.CATEGORIES, "overview": kartlar, "watchlist": izleme, "others": diger,
        "source": "live", "live_count": yeni, "total_count": len(liste), "stale": eski,
        "missing": [md.get_symbol_meta(s)["name"] for s in liste if s not in ozetler],
        "updated_at": simdi, "built": int(time.time()), "macro": generate_macro_summary(kartlar),
        "symbols": [[s, ozetler[s]["name"]] for s in ozetler],
    })


if __name__ == "__main__":
    main()
