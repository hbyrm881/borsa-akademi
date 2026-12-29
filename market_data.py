"""BorsaAkademi - Piyasa kataloğu, canlı Yahoo Finance istemcisi ve çevrimdışı demo veri üreteci."""

import json
import math
import random
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

# Kategori tanımları
CATEGORIES = [
    {"id": "all", "label": "Tümü"},
    {"id": "tr", "label": "Türkiye (BIST)"},
    {"id": "us", "label": "ABD"},
    {"id": "global", "label": "Avrupa & Asya"},
    {"id": "macro", "label": "Döviz, Emtia & Kripto"},
]

# Ana piyasa göstergeleri (üst kartlar için)
OVERVIEW_SYMBOLS = [
    {
        "symbol": "XU100.IS",
        "name": "BIST 100",
        "subtitle": "Borsa İstanbul Ana Endeks",
        "category": "tr",
        "currency": "TRY",
        "type": "index",
        "base_price": 10850.0,
        "vol": 0.017,
        "drift": 0.0007,
        "unit": "puan",
        "tip": "Borsa İstanbul'da işlem gören en yüksek piyasa değerli ve hacimli 100 şirketin genel performansını gösterir.",
    },
    {
        "symbol": "XU030.IS",
        "name": "BIST 30",
        "subtitle": "Büyük Ölçekli 30 Şirket",
        "category": "tr",
        "currency": "TRY",
        "type": "index",
        "base_price": 12180.0,
        "vol": 0.018,
        "drift": 0.0006,
        "unit": "puan",
        "tip": "Kurumsal ve yabancı yatırımcıların en yoğun işlem yaptığı, likiditesi en yüksek 30 dev şirketi kapsar.",
    },
    {
        "symbol": "^GSPC",
        "name": "S&P 500",
        "subtitle": "ABD Büyük 500 Şirket",
        "category": "us",
        "currency": "USD",
        "type": "index",
        "base_price": 6120.0,
        "vol": 0.010,
        "drift": 0.0005,
        "unit": "puan",
        "tip": "Küresel piyasaların en önemli barometresidir; ABD ekonomisinin geniş kesimini temsil eder.",
    },
    {
        "symbol": "^IXIC",
        "name": "Nasdaq",
        "subtitle": "ABD Teknoloji Endeksi",
        "category": "us",
        "currency": "USD",
        "type": "index",
        "base_price": 20340.0,
        "vol": 0.014,
        "drift": 0.0007,
        "unit": "puan",
        "tip": "Teknoloji ve büyüme şirketlerinin ağırlıklı olduğu endekstir. Faiz beklentilerine karşı oldukça duyarlıdır.",
    },
    {
        "symbol": "^DJI",
        "name": "Dow Jones",
        "subtitle": "ABD Sanayi Endeksi",
        "category": "us",
        "currency": "USD",
        "type": "index",
        "base_price": 44280.0,
        "vol": 0.009,
        "drift": 0.0004,
        "unit": "puan",
        "tip": "ABD'nin köklü 30 büyük sanayi ve hizmet şirketini içerir; değer odaklı piyasa havasını yansıtır.",
    },
    {
        "symbol": "^GDAXI",
        "name": "DAX 40",
        "subtitle": "Almanya Ana Endeksi",
        "category": "global",
        "currency": "EUR",
        "type": "index",
        "base_price": 20450.0,
        "vol": 0.011,
        "drift": 0.0004,
        "unit": "puan",
        "tip": "Avrupa'nın en büyük ekonomisi Almanya'nın önde gelen 40 şirketini ölçer; Türkiye ihracatıyla da yakından ilgilidir.",
    },
    {
        "symbol": "^FTSE",
        "name": "FTSE 100",
        "subtitle": "İngiltere Ana Endeksi",
        "category": "global",
        "currency": "GBP",
        "type": "index",
        "base_price": 8320.0,
        "vol": 0.008,
        "drift": 0.0003,
        "unit": "puan",
        "tip": "Londra Borsası'ndaki enerji, finans ve küresel tüketim devlerini barındıran savunmacı bir endekstir.",
    },
    {
        "symbol": "^N225",
        "name": "Nikkei 225",
        "subtitle": "Japonya Ana Endeksi",
        "category": "global",
        "currency": "JPY",
        "type": "index",
        "base_price": 39850.0,
        "vol": 0.014,
        "drift": 0.0004,
        "unit": "puan",
        "tip": "Asya piyasalarının yönünü belirleyen ana endekslerden biridir; Japon Yeni hareketlerine duyarlıdır.",
    },
    {
        "symbol": "TRY=X",
        "name": "USD / TRY",
        "subtitle": "Amerikan Doları / TL",
        "category": "macro",
        "currency": "TRY",
        "type": "fx",
        "base_price": 38.45,
        "vol": 0.004,
        "drift": 0.0008,
        "unit": "₺",
        "tip": "TL bazlı BIST getirilerini dolar bazlı değerlendirirken ve enflasyon/maliyet baskısını okurken kritik göstergedir.",
    },
    {
        "symbol": "EURTRY=X",
        "name": "EUR / TRY",
        "subtitle": "Euro / TL",
        "category": "macro",
        "currency": "TRY",
        "type": "fx",
        "base_price": 41.20,
        "vol": 0.005,
        "drift": 0.0008,
        "unit": "₺",
        "tip": "Avrupa'ya ihracat yapan Türk sanayi şirketlerinin gelirleri açısından yakından izlenir.",
    },
    {
        "symbol": "GC=F",
        "name": "Altın (ONS)",
        "subtitle": "Spot/Vadeli Altın",
        "category": "macro",
        "currency": "USD",
        "type": "commodity",
        "base_price": 2765.0,
        "vol": 0.011,
        "drift": 0.0006,
        "unit": "$",
        "tip": "Jeopolitik risk, enflasyon kaygısı ve faiz indirim beklentilerinde yatırımcıların sığındığı güvenli limandır.",
    },
    {
        "symbol": "BTC-USD",
        "name": "Bitcoin",
        "subtitle": "Kripto Piyasa Öncüsü",
        "category": "macro",
        "currency": "USD",
        "type": "crypto",
        "base_price": 98400.0,
        "vol": 0.032,
        "drift": 0.0010,
        "unit": "$",
        "tip": "Küresel likidite ve yüksek risk iştahını en hızlı yansıtan 7/24 işlem gören dijital varlıktır.",
    },
]

# Öne çıkan popüler hisseler (çalışma / izleme listesi için)
WATCHLIST_STOCKS = [
    {
        "symbol": "THYAO.IS",
        "name": "Türk Hava Yolları",
        "subtitle": "Havacılık • BIST 30",
        "category": "tr",
        "currency": "TRY",
        "type": "stock",
        "base_price": 328.5,
        "vol": 0.022,
        "drift": 0.0009,
        "unit": "₺",
        "tip": "Döviz bazlı geliri yüksek, petrol fiyatları ve küresel turizm talebinden etkilenen lider havacılık şirketi.",
    },
    {
        "symbol": "ASELS.IS",
        "name": "Aselsan",
        "subtitle": "Savunma Sanayi • BIST 30",
        "category": "tr",
        "currency": "TRY",
        "type": "stock",
        "base_price": 86.4,
        "vol": 0.024,
        "drift": 0.0008,
        "unit": "₺",
        "tip": "Uzun vadeli sipariş birikimi ve yüksek AR-GE yapısıyla savunma teknolojisi alanında öncü şirket.",
    },
    {
        "symbol": "GARAN.IS",
        "name": "Garanti BBVA",
        "subtitle": "Bankacılık • BIST 30",
        "category": "tr",
        "currency": "TRY",
        "type": "stock",
        "base_price": 134.8,
        "vol": 0.026,
        "drift": 0.0008,
        "unit": "₺",
        "tip": "Faiz kararları ve yabancı sermaye girişlerine karşı en hassas sektörlerden biri olan bankacılığın öncüsü.",
    },
    {
        "symbol": "KCHOL.IS",
        "name": "Koç Holding",
        "subtitle": "Holding • BIST 30",
        "category": "tr",
        "currency": "TRY",
        "type": "stock",
        "base_price": 196.2,
        "vol": 0.021,
        "drift": 0.0005,
        "unit": "₺",
        "tip": "Enerji, otomotiv, dayanıklı tüketim ve finans sektörlerinde çeşitlendirilmiş dev sanayi holdingi.",
    },
    {
        "symbol": "BIMAS.IS",
        "name": "BİM Mağazalar",
        "subtitle": "Perakende • BIST 30",
        "category": "tr",
        "currency": "TRY",
        "type": "stock",
        "base_price": 542.0,
        "vol": 0.019,
        "drift": 0.0006,
        "unit": "₺",
        "tip": "Defansif tüketim yapısı nedeniyle dalgalı piyasalarda genellikle daha dengeli seyreden perakende hissesi.",
    },
    {
        "symbol": "TUPRS.IS",
        "name": "Tüpraş",
        "subtitle": "Enerji & Rafineri • BIST 30",
        "category": "tr",
        "currency": "TRY",
        "type": "stock",
        "base_price": 162.5,
        "vol": 0.022,
        "drift": 0.0004,
        "unit": "₺",
        "tip": "Rafineri marjları, petrol fiyatları ve temettü verimi beklentisiyle öne çıkan enerji devi.",
    },
    {
        "symbol": "AAPL",
        "name": "Apple",
        "subtitle": "Teknoloji • Nasdaq",
        "category": "us",
        "currency": "USD",
        "type": "stock",
        "base_price": 238.5,
        "vol": 0.016,
        "drift": 0.0007,
        "unit": "$",
        "tip": "Güçlü nakit akışı ve hizmet gelirleriyle küresel teknoloji piyasasının en istikrarlı devlerinden biri.",
    },
    {
        "symbol": "NVDA",
        "name": "NVIDIA",
        "subtitle": "Yarı İletken • Nasdaq",
        "category": "us",
        "currency": "USD",
        "type": "stock",
        "base_price": 144.2,
        "vol": 0.031,
        "drift": 0.0014,
        "unit": "$",
        "tip": "Yapay zeka çipleri talebinin merkezinde yer alır; yüksek büyüme ve yüksek volatilite (oynaklık) örneğidir.",
    },
    {
        "symbol": "MSFT",
        "name": "Microsoft",
        "subtitle": "Yazılım & Bulut • Nasdaq",
        "category": "us",
        "currency": "USD",
        "type": "stock",
        "base_price": 438.0,
        "vol": 0.015,
        "drift": 0.0006,
        "unit": "$",
        "tip": "Bulut bilişim (Azure) ve kurumsal yazılım gelirleri sayesinde dengeli büyüyen teknoloji lideri.",
    },
    {
        "symbol": "TSLA",
        "name": "Tesla",
        "subtitle": "Otomotiv & Enerji • Nasdaq",
        "category": "us",
        "currency": "USD",
        "type": "stock",
        "base_price": 412.0,
        "vol": 0.036,
        "drift": 0.0009,
        "unit": "$",
        "tip": "Haber akışına ve beklentilere son derece duyarlı; teknik analizde destek/direnç ve RSI çalışmak için popüler bir örnek.",
    },
]

CATALOG_MAP = {item["symbol"]: item for item in (OVERVIEW_SYMBOLS + WATCHLIST_STOCKS)}

ALLOWED_RANGES = {
    "1mo": ("1d", 24),
    "3mo": ("1d", 68),
    "6mo": ("1d", 132),
    "1y": ("1d", 252),
}

SYMBOL_RE = re.compile(r"^[\^A-Za-z0-9.\-=]{1,20}$")

# Basit bellek içi önbellek
_CACHE = {}
CACHE_TTL_OVERVIEW = 60
CACHE_TTL_CHART = 120


class SymbolNotFound(ValueError):
    """Yahoo bu sembolü tanımıyor; uydurma veri göstermek yerine hata verilir."""


def is_valid_symbol(symbol):
    return bool(symbol and SYMBOL_RE.match(symbol.strip()))


def get_symbol_meta(symbol):
    sym = symbol.upper()
    if sym in CATALOG_MAP:
        return dict(CATALOG_MAP[sym])
    # Bilinmeyen özel semboller için varsayılan bilgi
    is_bist = sym.endswith(".IS")
    return {
        "symbol": sym,
        "name": sym.replace(".IS", ""),
        "subtitle": "Borsa İstanbul Hissesi" if is_bist else "Uluslararası Sembol",
        "category": "tr" if is_bist else "us",
        "currency": "TRY" if is_bist else "USD",
        "type": "stock",
        "base_price": 100.0,
        "vol": 0.022,
        "drift": 0.0004,
        "unit": "₺" if is_bist else "$",
        "tip": "Özel olarak aradığınız sembol. Fiyat hareketlerini trend, RSI, MACD ve hacim eşliğinde inceleyebilirsiniz.",
    }


def _fetch_yahoo_json(symbol, range_key="3mo", interval="1d", timeout=5.0):
    """Yahoo Finance public chart API'den veri çeker."""
    encoded = urllib.parse.quote(symbol, safe="")
    urls = [
        f"https://query1.finance.yahoo.com/v8/finance/chart/{encoded}?range={range_key}&interval={interval}&includePrePost=false",
        f"https://query2.finance.yahoo.com/v8/finance/chart/{encoded}?range={range_key}&interval={interval}&includePrePost=false",
    ]
    ctx = ssl.create_default_context()
    headers = {
        # Yahoo, tam tarayıcı kimliği taklit eden istekleri 429 ile reddediyor; kısa kimlik çalışıyor.
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json",
    }
    last_err = None
    for url in urls:
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                if resp.status == 200:
                    payload = json.loads(resp.read().decode("utf-8"))
                    result = payload.get("chart", {}).get("result")
                    if result and isinstance(result, list):
                        return result[0]
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                raise SymbolNotFound(f"Bu sembol bulunamadı: {symbol}. BIST hisseleri .IS ile biter (örnek: THYAO.IS).")
            last_err = exc
        except (ValueError, OSError) as exc:
            last_err = exc
    if last_err:
        raise last_err
    raise RuntimeError("Yahoo Finance yanıtı boş döndü.")


def _parse_yahoo_result(symbol, raw):
    meta_api = raw.get("meta", {})
    timestamps = raw.get("timestamp") or []
    quote = (raw.get("indicators", {}).get("quote") or [{}])[0]
    opens = quote.get("open") or []
    highs = quote.get("high") or []
    lows = quote.get("low") or []
    closes = quote.get("close") or []
    volumes = quote.get("volume") or []

    try:
        tz = ZoneInfo(meta_api.get("exchangeTimezoneName") or "UTC")
    except Exception:
        tz = timezone.utc

    candles = []
    for i, ts in enumerate(timestamps):
        o = opens[i] if i < len(opens) else None
        h = highs[i] if i < len(highs) else None
        l = lows[i] if i < len(lows) else None
        c = closes[i] if i < len(closes) else None
        v = volumes[i] if i < len(volumes) else 0
        if None in (o, h, l, c):
            continue
        dt = datetime.fromtimestamp(ts, tz=tz).strftime("%Y-%m-%d")
        if candles and candles[-1]["date"] == dt:
            candles.pop()  # aynı güne ait iki kayıt varsa sonuncusu geçerlidir
        candles.append({
            "date": dt,
            "open": round(float(o), 4),
            "high": round(float(h), 4),
            "low": round(float(l), 4),
            "close": round(float(c), 4),
            "volume": int(v or 0),
        })

    if len(candles) < 2:
        raise ValueError("Yeterli mum verisi yok.")

    last_close = float(meta_api.get("regularMarketPrice") or candles[-1]["close"])
    # Son mum kapanışını güncel fiyatla uyumlu tut
    prev_close = float(meta_api.get("chartPreviousClose") or meta_api.get("previousClose") or candles[-2]["close"])
    if len(candles) >= 2:
        # Günlük değişim için bir önceki işlem gününün kapanışı daha doğrudur
        daily_prev = candles[-2]["close"]
        if daily_prev > 0:
            prev_close = daily_prev
    # Vadeli kontratlarda dünkü mum başka kontrata ait olabilir; Yahoo'nun kendi değişimi daha doğrudur
    api_pct = meta_api.get("regularMarketChangePercent")
    if api_pct is not None and api_pct > -100:
        prev_close = last_close / (1 + api_pct / 100.0)

    change = last_close - prev_close
    change_pct = (change / prev_close * 100.0) if prev_close else 0.0

    regular = (meta_api.get("currentTradingPeriod") or {}).get("regular") or {}
    session_open = (time.time() < (regular.get("end") or 0)
                    and candles[-1]["date"] == datetime.now(tz).strftime("%Y-%m-%d"))

    info = get_symbol_meta(symbol)
    if meta_api.get("currency"):
        info["currency"] = meta_api["currency"]
        if symbol.upper() not in CATALOG_MAP:
            info["unit"] = {"TRY": "₺", "USD": "$"}.get(meta_api["currency"], "")
    if meta_api.get("shortName") and symbol.upper() not in CATALOG_MAP:
        info["name"] = meta_api["shortName"]

    return {
        "meta": info,
        "source": "live",
        "session_open": session_open,
        "updated_at": datetime.now().strftime("%H:%M:%S"),
        "price": round(last_close, 4),
        "prev_close": round(prev_close, 4),
        "change": round(change, 4),
        "change_pct": round(change_pct, 2),
        "market_state": meta_api.get("marketState", "REGULAR"),
        "exchange": meta_api.get("exchangeName", ""),
        "candles": candles,
    }


def _generate_demo_candles(symbol, range_key="3mo"):
    """Çevrimdışı veya API kısıtlı olduğunda eğitici, gerçekçi OHLCV verisi üretir."""
    info = get_symbol_meta(symbol)
    _, count = ALLOWED_RANGES.get(range_key, ("1d", 68))
    # Göstergelerin (SMA50, MACD) dolu görünmesi için en az 90 gün üretip son kısmını döndür
    total_days = max(count, 260)

    # Sembol bazlı deterministik ama güne göre hafif değişen seed
    seed_str = f"{symbol.upper()}-{datetime.now().strftime('%Y-%m-%d')}"
    seed_val = sum((i + 1) * ord(ch) for i, ch in enumerate(seed_str))
    rng = random.Random(seed_val)

    base = info["base_price"]
    vol = info["vol"]
    drift = info["drift"]
    is_crypto = info["type"] == "crypto"

    # Farklı sembollerin farklı öğretici piyasa fazlarında olmasını sağla
    phase_offset = (seed_val % 360) * math.pi / 180.0
    price = base * (0.86 if drift >= 0.0006 else 0.96)

    # Tarih listesi oluştur (bugünden geriye)
    end_date = datetime.now().date()
    dates = []
    cur = end_date
    while len(dates) < total_days:
        if is_crypto or cur.weekday() < 5:
            dates.append(cur)
        cur -= timedelta(days=1)
    dates.reverse()

    candles = []
    avg_vol = 4_500_000 if info["type"] in ("stock", "index") else 120_000
    if info["type"] == "fx":
        avg_vol = 0
    if info["type"] == "index":
        avg_vol = 95_000_000

    for i, d in enumerate(dates):
        # Hafif sinüzoidal dalga + trend + rassal hareket -> gerçekçi destek/direnç ve RSI salınımları
        wave = math.sin(i / 11.0 + phase_offset) * (vol * 0.42)
        wave2 = math.cos(i / 29.0 + phase_offset * 0.7) * (vol * 0.28)
        shock = rng.gauss(0, vol)
        ret = drift + wave + wave2 + shock
        # Aşırı sıçramaları yumuşat
        ret = max(min(ret, vol * 2.8), -vol * 2.8)

        open_p = price * (1 + rng.gauss(0, vol * 0.22))
        close_p = max(open_p * (1 + ret), 0.01)
        body_high = max(open_p, close_p)
        body_low = min(open_p, close_p)
        wick_up = abs(rng.gauss(0, vol * 0.48)) * body_high
        wick_dn = abs(rng.gauss(0, vol * 0.48)) * body_low
        high_p = body_high + wick_up
        low_p = max(body_low - wick_dn, 0.01)

        if avg_vol > 0:
            move_boost = 1.0 + min(abs(ret) / max(vol, 0.001), 2.5) * 0.45
            volume = int(avg_vol * move_boost * rng.uniform(0.65, 1.48))
        else:
            volume = 0

        candles.append({
            "date": d.strftime("%Y-%m-%d"),
            "open": round(open_p, 4),
            "high": round(high_p, 4),
            "low": round(low_p, 4),
            "close": round(close_p, 4),
            "volume": volume,
        })
        price = close_p

    # En son birkaç muma sembol bazlı ilginç formasyon dokunuşu olmadan da doğal veriyi koru
    # Sadece seçili aralıktan biraz fazlasını (SMA50 için) veya tam sayıyı gönder
    sliced = candles[-count:] if len(candles) > count else candles
    last_close = sliced[-1]["close"]
    prev_close = sliced[-2]["close"] if len(sliced) >= 2 else last_close
    change = last_close - prev_close
    change_pct = (change / prev_close * 100.0) if prev_close else 0.0

    return {
        "meta": info,
        "source": "demo",
        "updated_at": datetime.now().strftime("%H:%M:%S"),
        "price": round(last_close, 4),
        "prev_close": round(prev_close, 4),
        "change": round(change, 4),
        "change_pct": round(change_pct, 2),
        "market_state": "DEMO",
        "exchange": "Simülasyon (Çevrimdışı Eğitim Modu)",
        "candles": sliced,
        "full_candles": candles,
    }


def get_chart_series(symbol, range_key="3mo", force_refresh=False):
    """Tek bir sembol için mum verisi döndürür (önce canlı, başarısızsa eğitici demo)."""
    sym = symbol.strip().upper()
    if not is_valid_symbol(sym):
        raise ValueError("Geçersiz sembol formatı.")
    if range_key not in ALLOWED_RANGES:
        range_key = "3mo"

    cache_key = f"chart:{sym}:{range_key}"
    now = time.time()
    if not force_refresh and cache_key in _CACHE:
        ts, data = _CACHE[cache_key]
        if now - ts < CACHE_TTL_CHART:
            return data

    # SMA50 ve MACD hesaplamak için API'den 1mo/3mo seçili olsa bile yeterli geçmiş çek
    fetch_range = "6mo" if range_key in ("1mo", "3mo") else range_key
    interval, display_count = ALLOWED_RANGES[range_key]

    try:
        raw = _fetch_yahoo_json(sym, range_key=fetch_range, interval=interval, timeout=4.5)
        parsed = _parse_yahoo_result(sym, raw)
        parsed["full_candles"] = parsed["candles"]
        if len(parsed["candles"]) > display_count:
            parsed["candles"] = parsed["candles"][-display_count:]
    except SymbolNotFound:
        if sym.isalnum():  # THYAO yazılırsa THYAO.IS denenir
            return get_chart_series(sym + ".IS", range_key, force_refresh)
        raise
    except Exception:
        # Önce eldeki son gerçek veri; hiç yoksa açıkça işaretlenmiş örnek veri
        old = _CACHE.get(cache_key)
        if old and old[1]["source"] == "live":
            return old[1]
        parsed = _generate_demo_candles(sym, range_key=range_key)

    _CACHE[cache_key] = (now, parsed)
    return parsed


def _summarize_item(series):
    closes = [c["close"] for c in series["candles"][-25:]]
    meta = series["meta"]
    return {
        "symbol": meta["symbol"],
        "name": meta["name"],
        "subtitle": meta["subtitle"],
        "category": meta["category"],
        "currency": meta["currency"],
        "type": meta["type"],
        "unit": meta["unit"],
        "tip": meta["tip"],
        "price": series["price"],
        "prev_close": series["prev_close"],
        "change": series["change"],
        "change_pct": series["change_pct"],
        "sparkline": closes,
        "source": series["source"],
        "market_state": series["market_state"],
    }


def get_overview_data(force_refresh=False):
    """Tüm ana piyasaları + popüler izleme listesini döndürür."""
    cache_key = "overview:all"
    now = time.time()
    if not force_refresh and cache_key in _CACHE:
        ts, data = _CACHE[cache_key]
        if now - ts < CACHE_TTL_OVERVIEW:
            return data

    # İlk sembolle canlı bağlantı testi yap; tamamen çevrimdışıysa diğerlerinde bekleme yapma
    live_available = True
    try:
        first_sym = OVERVIEW_SYMBOLS[0]["symbol"]
        first_series = get_chart_series(first_sym, range_key="1mo", force_refresh=force_refresh)
        live_available = first_series["source"] == "live"
    except Exception:
        live_available = False
        first_series = _generate_demo_candles(OVERVIEW_SYMBOLS[0]["symbol"], range_key="1mo")

    overview_items = [_summarize_item(first_series)]
    live_count = 1 if first_series["source"] == "live" else 0

    def _load_one(sym):
        if live_available:
            try:
                return get_chart_series(sym, range_key="1mo", force_refresh=force_refresh)
            except SymbolNotFound:
                return None
        return _generate_demo_candles(sym, range_key="1mo")

    if live_available:
        rest_syms = [item["symbol"] for item in OVERVIEW_SYMBOLS[1:]] + [item["symbol"] for item in WATCHLIST_STOCKS]
        with ThreadPoolExecutor(max_workers=6) as pool:
            results = list(pool.map(_load_one, rest_syms))
        ov_len = len(OVERVIEW_SYMBOLS) - 1
        ov_results = results[:ov_len]
        wl_results = results[ov_len:]
    else:
        ov_results = [_generate_demo_candles(item["symbol"], range_key="1mo") for item in OVERVIEW_SYMBOLS[1:]]
        wl_results = [_generate_demo_candles(item["symbol"], range_key="1mo") for item in WATCHLIST_STOCKS]

    # Canlı modda gelmeyen semboller gizlenir: gerçek fiyatların arasına örnek fiyat karışmasın
    missing = []
    if live_available:
        for sym, series in zip(rest_syms, results):
            if series is None or series["source"] != "live":
                missing.append(get_symbol_meta(sym)["name"])
        ov_results = [s for s in ov_results if s and s["source"] == "live"]
        wl_results = [s for s in wl_results if s and s["source"] == "live"]

    for series in ov_results:
        if series["source"] == "live":
            live_count += 1
        overview_items.append(_summarize_item(series))

    watchlist_items = []
    for series in wl_results:
        if series["source"] == "live":
            live_count += 1
        watchlist_items.append(_summarize_item(series))

    total = len(overview_items) + len(watchlist_items)
    if live_count == total:
        overall_source = "live"
    elif live_count > 0:
        overall_source = "mixed"
    else:
        overall_source = "demo"

    payload = {
        "categories": CATEGORIES,
        "overview": overview_items,
        "watchlist": watchlist_items,
        "source": overall_source,
        "live_count": live_count,
        "total_count": total,
        "missing": missing,
        "updated_at": datetime.now().strftime("%d.%m.%Y %H:%M:%S"),
    }
    _CACHE[cache_key] = (now, payload)
    return payload
