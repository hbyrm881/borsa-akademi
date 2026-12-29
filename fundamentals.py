"""BorsaAkademi - Şirket bilançoları ve 2 yıllık fiyat geçmişi (Yahoo Finance)."""

import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

ONBELLEK_SN = 60
BILANCO_SN = 6 * 3600

onbellek = {}
kilit = threading.Lock()


class VeriHatasi(Exception):
    pass


def cek(yol, sembol):
    """Yahoo'dan JSON alır; bir sunucu yanıt vermezse diğerini dener."""
    son_hata = None
    for sunucu in ("query1", "query2"):
        istek = urllib.request.Request(
            "https://%s.finance.yahoo.com%s" % (sunucu, yol),
            headers={"User-Agent": "Mozilla/5.0"},
        )
        try:
            with urllib.request.urlopen(istek, timeout=12) as yanit:
                return json.load(yanit)
        except urllib.error.HTTPError as hata:
            if hata.code == 404:
                raise VeriHatasi("Bu sembol bulunamadı: %s" % sembol)
            son_hata = hata
        except (OSError, ValueError) as hata:
            son_hata = hata
    raise VeriHatasi("Veri kaynağına ulaşılamadı (%s)" % son_hata)


def yahoo(sembol, ham=None):
    """2 yıllık günlük veriyi çeker, boş günleri atar."""
    ham = ham or cek("/v8/finance/chart/%s?range=2y&interval=1d" % urllib.parse.quote(sembol), sembol)
    sonuc = (ham.get("chart") or {}).get("result")
    if not sonuc or not sonuc[0].get("timestamp"):
        raise VeriHatasi("Bu sembol için veri yok: %s" % sembol)
    sonuc = sonuc[0]
    meta = sonuc["meta"]
    q = sonuc["indicators"]["quote"][0]
    mumlar = []
    for i, t in enumerate(sonuc["timestamp"]):
        ohlc = [q[k][i] for k in ("open", "high", "low", "close")]
        if any(x is None for x in ohlc):
            continue
        mumlar.append([t] + ohlc + [q["volume"][i] or 0])
    if len(mumlar) < 2:
        raise VeriHatasi("Bu sembol için yeterli veri yok: %s" % sembol)
    return {
        "sembol": sembol,
        "ad": meta.get("longName") or meta.get("shortName") or sembol,
        "para": meta.get("currency") or "",
        "dilim": meta.get("exchangeTimezoneName") or "UTC",
        "fiyat": meta.get("regularMarketPrice"),
        "yuzde": meta.get("regularMarketChangePercent"),
        "zaman": meta.get("regularMarketTime"),
        "seansSonu": ((meta.get("currentTradingPeriod") or {}).get("regular") or {}).get("end"),
        "mumlar": mumlar,
    }


BILANCO = {
    "TotalAssets": "varlik",
    "CurrentAssets": "donen",
    "CashCashEquivalentsAndShortTermInvestments": "nakit",
    "TotalLiabilitiesNetMinorityInterest": "borclar",
    "CurrentLiabilities": "kvBorc",
    "TotalDebt": "finBorc",
    "StockholdersEquity": "ozkaynak",
    "TotalEquityGrossMinorityInterest": "ozkaynakTum",
}
AKIS = {
    "OperatingRevenue": "satis",
    "OperatingIncome": "faaliyetKari",
    "NetIncome": "netKar",
    "OperatingCashFlow": "isletmeNakit",
    "CapitalExpenditure": "yatirim",  # Yahoo'da eksi değerdir
}


def bilanco(sembol):
    """Son bilanço, son 12 ay (yoksa son yıl) sonuçları ve yıllık geçmiş."""
    turler = (["annual" + t for t in list(BILANCO) + list(AKIS)]
              + ["quarterly" + t for t in BILANCO] + ["trailing" + t for t in AKIS])
    s = urllib.parse.quote(sembol)
    ham = cek("/ws/fundamentals-timeseries/v1/finance/timeseries/%s?symbol=%s&type=%s"
              "&period1=1500000000&period2=%d" % (s, s, ",".join(turler), time.time()), sembol)
    donem = {"annual": {}, "quarterly": {}, "trailing": {}}
    paralar = []
    for seri in (ham.get("timeseries") or {}).get("result") or []:
        tam = seri["meta"]["type"][0]
        tur = next(t for t in donem if tam.startswith(t))
        alan = tam[len(tur):]
        for x in seri.get(tam) or []:
            if x:
                donem[tur].setdefault(x["asOfDate"], {})[BILANCO.get(alan) or AKIS[alan]] = x["reportedValue"]["raw"]
                paralar.append(x["currencyCode"])
    tamlar = [(t, a) for tur in ("annual", "quarterly") for t, a in donem[tur].items()
              if a.get("varlik") and a.get("borclar") is not None and a.get("ozkaynak") is not None]
    if not tamlar:
        raise VeriHatasi("Bu sembol için bilanço verisi yok: %s" % sembol)
    tarih, son = max(tamlar, key=lambda x: x[0])
    akis = None
    for tur in ("trailing", "annual"):
        uygun = [t for t, a in donem[tur].items() if a.get("netKar") is not None
                 and (tur == "annual" or t == tarih)]
        if uygun:
            akis = {"tarih": max(uygun), "tur": tur, "alan": donem[tur][max(uygun)]}
            break
    # Dolarla raporlayan şirketlerde kaynak bazı yılları yanlışlıkla TRY etiketliyor.
    yabanci = sorted({p for p in paralar if p != "TRY"})
    return {
        "sembol": sembol,
        "para": yabanci[0] if yabanci else "TRY",
        "paraTutarsiz": len(set(paralar)) > 1,
        "bilanco": {"tarih": tarih, "alan": son},
        "akis": akis,
        "gecmis": [{"tarih": t, "alan": a} for t, a in sorted(donem["annual"].items()) if a.get("varlik")],
    }


def getir(sembol, kaynak=yahoo, sure=ONBELLEK_SN):
    anahtar = (kaynak.__name__, sembol)
    with kilit:
        kayit = onbellek.get(anahtar)
    if kayit and time.time() - kayit[0] < sure:
        return kayit[1]
    try:
        veri = kaynak(sembol)
    except VeriHatasi:
        if kayit:  # bağlantı koptuysa eldeki son veriyi "eski" işaretiyle ver
            return dict(kayit[1], eski=True)
        raise
    with kilit:
        onbellek[anahtar] = (time.time(), veri)
    return veri
