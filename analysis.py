"""BorsaAkademi - Teknik indikatör hesaplama ve eğitici Türkçe yorum motoru."""

import math


def _sma(values, period):
    out = [None] * len(values)
    if period <= 0 or len(values) < period:
        return out
    window_sum = sum(values[:period])
    out[period - 1] = round(window_sum / period, 4)
    for i in range(period, len(values)):
        window_sum += values[i] - values[i - period]
        out[i] = round(window_sum / period, 4)
    return out


def _ema(values, period):
    out = [None] * len(values)
    if period <= 0 or len(values) < period:
        return out
    k = 2.0 / (period + 1)
    ema_val = sum(values[:period]) / period
    out[period - 1] = round(ema_val, 4)
    for i in range(period, len(values)):
        ema_val = values[i] * k + ema_val * (1 - k)
        out[i] = round(ema_val, 4)
    return out


def _rsi(values, period=14):
    """Wilder's RSI (14)."""
    out = [None] * len(values)
    if len(values) <= period:
        return out
    gains = []
    losses = []
    for i in range(1, len(values)):
        diff = values[i] - values[i - 1]
        gains.append(max(diff, 0.0))
        losses.append(max(-diff, 0.0))

    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period
    if avg_loss == 0:
        out[period] = 100.0 if avg_gain > 0 else 50.0
    else:
        rs = avg_gain / avg_loss
        out[period] = round(100.0 - (100.0 / (1.0 + rs)), 2)

    for i in range(period, len(gains)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period
        if avg_loss == 0:
            out[i + 1] = 100.0 if avg_gain > 0 else 50.0
        else:
            rs = avg_gain / avg_loss
            out[i + 1] = round(100.0 - (100.0 / (1.0 + rs)), 2)
    return out


def _macd(values, fast=12, slow=26, signal_period=9):
    ema_fast = _ema(values, fast)
    ema_slow = _ema(values, slow)
    macd_line = [None] * len(values)
    for i in range(len(values)):
        if ema_fast[i] is not None and ema_slow[i] is not None:
            macd_line[i] = round(ema_fast[i] - ema_slow[i], 4)

    # Sinyal çizgisi yalnızca dolu MACD değerleri üzerinde hesaplanır
    valid_indices = [i for i, v in enumerate(macd_line) if v is not None]
    signal_line = [None] * len(values)
    histogram = [None] * len(values)
    if len(valid_indices) >= signal_period:
        valid_vals = [macd_line[i] for i in valid_indices]
        sig_vals = _ema(valid_vals, signal_period)
        for idx, sv in zip(valid_indices, sig_vals):
            if sv is not None:
                signal_line[idx] = round(sv, 4)
                histogram[idx] = round(macd_line[idx] - sv, 4)
    return macd_line, signal_line, histogram


def _bollinger(values, period=20, num_std=2.0):
    upper = [None] * len(values)
    middle = [None] * len(values)
    lower = [None] * len(values)
    if len(values) < period:
        return upper, middle, lower
    for i in range(period - 1, len(values)):
        window = values[i - period + 1 : i + 1]
        mean = sum(window) / period
        variance = sum((x - mean) ** 2 for x in window) / period
        std = math.sqrt(variance)
        middle[i] = round(mean, 4)
        upper[i] = round(mean + num_std * std, 4)
        lower[i] = round(mean - num_std * std, 4)
    return upper, middle, lower


def _support_resistance(candles):
    """Görünür mumlar üzerinde swing pivotları + uç değerlerle destek ve direnç bulur."""
    if len(candles) < 7:
        lows = [c["low"] for c in candles]
        highs = [c["high"] for c in candles]
        return {
            "supports": [round(min(lows), 4)],
            "resistances": [round(max(highs), 4)],
            "period_low": round(min(lows), 4),
            "period_high": round(max(highs), 4),
        }

    price = candles[-1]["close"]
    pivot_lows = []
    pivot_highs = []
    win = 2
    for i in range(win, len(candles) - win):
        low_i = candles[i]["low"]
        high_i = candles[i]["high"]
        if all(low_i <= candles[j]["low"] for j in range(i - win, i + win + 1) if j != i):
            pivot_lows.append(low_i)
        if all(high_i >= candles[j]["high"] for j in range(i - win, i + win + 1) if j != i):
            pivot_highs.append(high_i)

    def _cluster(levels, tol_pct=0.015):
        if not levels:
            return []
        levels = sorted(levels)
        clusters = [[levels[0]]]
        for lv in levels[1:]:
            if abs(lv - clusters[-1][-1]) / max(clusters[-1][-1], 1e-6) <= tol_pct:
                clusters[-1].append(lv)
            else:
                clusters.append([lv])
        # Güç = dokunma sayısı, değer = ortalama
        scored = [(round(sum(c) / len(c), 4), len(c)) for c in clusters]
        return scored

    sup_candidates = [lv for lv in pivot_lows if lv <= price * 0.995]
    res_candidates = [lv for lv in pivot_highs if lv >= price * 1.005]

    sup_clustered = _cluster(sup_candidates)
    res_clustered = _cluster(res_candidates)

    # Fiyata en yakın 2 destek (azalan sırada) ve 2 direnç (artan sırada)
    sup_clustered.sort(key=lambda x: (-x[0]))
    res_clustered.sort(key=lambda x: x[0])

    supports = [s[0] for s in sup_clustered[:2]]
    resistances = [r[0] for r in res_clustered[:2]]

    period_low = round(min(c["low"] for c in candles), 4)
    period_high = round(max(c["high"] for c in candles), 4)

    if not supports:
        supports = [period_low]
    if not resistances:
        resistances = [period_high]

    return {
        "supports": supports,
        "resistances": resistances,
        "period_low": period_low,
        "period_high": period_high,
    }


def _detect_patterns(candles):
    """Son 15 mumda temel Japon mum formasyonlarını tespit eder."""
    found = []
    start = max(1, len(candles) - 18)
    for i in range(start, len(candles)):
        c = candles[i]
        p = candles[i - 1]
        body = abs(c["close"] - c["open"])
        rng = max(c["high"] - c["low"], 1e-9)
        upper_wick = c["high"] - max(c["open"], c["close"])
        lower_wick = min(c["open"], c["close"]) - c["low"]
        is_bull = c["close"] >= c["open"]
        p_bull = p["close"] >= p["open"]
        p_body = abs(p["close"] - p["open"])
        body_ratio = body / rng

        pattern = None
        # Yutan Boğa (Bullish Engulfing)
        if (not p_bull) and is_bull and c["open"] <= p["close"] and c["close"] >= p["open"] and body > p_body * 1.08 and body_ratio > 0.45:
            pattern = {
                "type": "bullish_engulfing",
                "name": "Yutan Boğa",
                "bias": "bullish",
                "short": "YB",
                "reliability": "Orta-Yüksek",
                "desc": "Yeşil mum önceki kırmızı mumu tamamen içine aldı. Satıcıların gücünün tükendiğini ve alıcıların kontrolü devralabileceğini gösterir.",
            }
        # Yutan Ayı (Bearish Engulfing)
        elif p_bull and (not is_bull) and c["open"] >= p["close"] and c["close"] <= p["open"] and body > p_body * 1.08 and body_ratio > 0.45:
            pattern = {
                "type": "bearish_engulfing",
                "name": "Yutan Ayı",
                "bias": "bearish",
                "short": "YA",
                "reliability": "Orta-Yüksek",
                "desc": "Kırmızı mum önceki yeşil mumu tamamen yuttu. Yükseliş sonrasında görüldüğünde kâr satışı ve geri çekilme uyarısı verir.",
            }
        # Çekiç (Hammer)
        elif lower_wick >= body * 2.0 and upper_wick <= max(body * 0.45, rng * 0.12) and body_ratio <= 0.38 and rng / max(c["close"], 1e-6) > 0.008:
            # Öncesinde düşüş varsa klasik çekiç
            lookback = candles[max(0, i - 5) : i]
            downtrend_before = lookback and c["close"] < lookback[0]["close"]
            pattern = {
                "type": "hammer" if downtrend_before else "hanging_man",
                "name": "Çekiç (Hammer)" if downtrend_before else "Asılı Adam",
                "bias": "bullish" if downtrend_before else "bearish",
                "short": "ÇK" if downtrend_before else "AA",
                "reliability": "Orta",
                "desc": (
                    "Uzun alt fitil, gün içinde satıcıların fiyatı aşağı ittiğini ancak kapanışta alıcıların güçlü şekilde geri döndüğünü gösterir."
                    if downtrend_before
                    else "Yükseliş sonrası uzun alt fitil, ilk ciddi satış baskısının belirdiğine işaret eder; ertesi mumun teyidi beklenir."
                ),
            }
        # Kayan Yıldız (Shooting Star)
        elif upper_wick >= body * 2.0 and lower_wick <= max(body * 0.45, rng * 0.12) and body_ratio <= 0.38 and rng / max(c["close"], 1e-6) > 0.008:
            pattern = {
                "type": "shooting_star",
                "name": "Kayan Yıldız",
                "bias": "bearish",
                "short": "KY",
                "reliability": "Orta",
                "desc": "Uzun üst fitil, fiyatın yukarı denendiğini ancak alıcıların o seviyede kalamayıp satış yediğini anlatır.",
            }
        # Doji
        elif body_ratio <= 0.10 and rng / max(c["close"], 1e-6) > 0.007:
            pattern = {
                "type": "doji",
                "name": "Doji (Kararsızlık)",
                "bias": "neutral",
                "short": "DJ",
                "reliability": "Teyit Gerekir",
                "desc": "Açılış ve kapanış neredeyse aynı seviyede. Alıcılar ile satıcılar yenişemedi; yön değişimi veya duraksama habercisi olabilir.",
            }
        # Güçlü Marubozu
        elif body_ratio >= 0.85 and rng / max(c["close"], 1e-6) > 0.018:
            pattern = {
                "type": "marubozu_bull" if is_bull else "marubozu_bear",
                "name": "Yükseliş Marubozu" if is_bull else "Düşüş Marubozu",
                "bias": "bullish" if is_bull else "bearish",
                "short": "MB" if is_bull else "MS",
                "reliability": "Orta-Yüksek",
                "desc": (
                    "Fitili neredeyse olmayan güçlü yeşil mum: gün boyu alıcılar hakim oldu, momentum yüksek."
                    if is_bull
                    else "Fitili neredeyse olmayan güçlü kırmızı mum: gün boyu satıcılar hakim oldu, satış baskısı belirgin."
                ),
            }

        if pattern:
            pattern["index"] = i
            pattern["date"] = c["date"]
            pattern["price"] = c["close"]
            found.append(pattern)

    # En son 4 formasyonu döndür (en yeni başta yorum için, indeksler grafik için)
    return found[-4:]


def _fmt_num(val, unit=""):
    if val is None:
        return "—"
    if abs(val) >= 1000:
        s = f"{val:,.2f}"
    elif abs(val) >= 1:
        s = f"{val:,.2f}"
    else:
        s = f"{val:.4f}"
    # Türkçe sayı formatı (10.850,25)
    s = s.replace(",", "_").replace(".", ",").replace("_", ".")
    if unit == "$":
        return f"${s}"
    if unit == "₺":
        return f"₺{s}"
    return s


def _volatility_annual(closes):
    if len(closes) < 10:
        return None
    recent = closes[-21:]
    rets = []
    for i in range(1, len(recent)):
        if recent[i - 1] > 0:
            rets.append((recent[i] - recent[i - 1]) / recent[i - 1])
    if len(rets) < 5:
        return None
    mean = sum(rets) / len(rets)
    var = sum((r - mean) ** 2 for r in rets) / len(rets)
    daily_std = math.sqrt(var)
    return round(daily_std * math.sqrt(252) * 100.0, 1)


def analyze_series(series):
    """Mum serisi üzerinden göstergeleri ve Türkçe eğitici yorumu üretir."""
    display_candles = series["candles"]
    full_candles = series.get("full_candles") or display_candles
    meta = series["meta"]
    unit = meta.get("unit", "")

    full_closes = [c["close"] for c in full_candles]
    full_volumes = [c["volume"] for c in full_candles]

    sma20_full = _sma(full_closes, 20)
    sma50_full = _sma(full_closes, 50)
    ema20_full = _ema(full_closes, 20)
    rsi_full = _rsi(full_closes, 14)
    macd_full, sig_full, hist_full = _macd(full_closes, 12, 26, 9)
    bb_up_full, bb_mid_full, bb_lo_full = _bollinger(full_closes, 20, 2.0)
    vol_sma20_full = _sma([float(v) for v in full_volumes], 20)

    # Görünen mum sayısına hizala
    n = len(display_candles)
    sma20 = sma20_full[-n:]
    sma50 = sma50_full[-n:]
    ema20 = ema20_full[-n:]
    rsi = rsi_full[-n:]
    macd = macd_full[-n:]
    signal = sig_full[-n:]
    hist = hist_full[-n:]
    bb_upper = bb_up_full[-n:]
    bb_middle = bb_mid_full[-n:]
    bb_lower = bb_lo_full[-n:]
    vol_sma20 = vol_sma20_full[-n:]

    # Güncel son değerler
    price = display_candles[-1]["close"]
    last_sma20 = sma20_full[-1]
    last_sma50 = sma50_full[-1]
    last_ema20 = ema20_full[-1]
    last_rsi = rsi_full[-1]
    last_macd = macd_full[-1]
    last_sig = sig_full[-1]
    last_hist = hist_full[-1]
    prev_hist = hist_full[-2] if len(hist_full) >= 2 else None
    last_bb_up = bb_up_full[-1]
    last_bb_lo = bb_lo_full[-1]
    # Seans sürerken bugünün hacmi yarımdır; son tamamlanan günü değerlendir
    vi = -2 if len(full_candles) > 2 and (series.get("session_open") or not full_volumes[-1]) else -1
    last_vol = full_volumes[vi]
    last_vol_avg = vol_sma20_full[vi]
    vol_ratio = (last_vol / last_vol_avg) if (last_vol and last_vol_avg and last_vol_avg > 0) else None
    ann_vol = _volatility_annual(full_closes)

    # Dönem performansı (görünen aralık)
    first_close = display_candles[0]["close"]
    period_change_pct = round(((price - first_close) / first_close * 100.0), 2) if first_close else 0.0

    # Destek / Direnç
    sr = _support_resistance(display_candles)
    nearest_sup = sr["supports"][0] if sr["supports"] else None
    nearest_res = sr["resistances"][0] if sr["resistances"] else None
    dist_sup_pct = round((price - nearest_sup) / price * 100.0, 1) if nearest_sup and price else None
    dist_res_pct = round((nearest_res - price) / price * 100.0, 1) if nearest_res and price else None

    # Formasyonlar
    patterns = _detect_patterns(display_candles)

    # ---- EĞİTİCİ PUANLAMA (0-100, başlangıç 50) ----
    score = 50
    factors = []

    # 1. Trend & Hareketli Ortalamalar
    if last_sma20 is not None and last_sma50 is not None:
        if price > last_sma20 and price > last_sma50 and last_sma20 > last_sma50:
            score += 18
            trend_label = "Güçlü Yükseliş Trendi"
            trend_tone = "bullish"
            factors.append({"label": "Trend & Ortalamalar", "delta": +18, "note": "Fiyat hem SMA20 hem SMA50 üzerinde ve kısa ortalama uzun ortalamanın üstünde (pozitif dizilim)."})
            trend_now = f"Fiyat ({_fmt_num(price, unit)}), hem 20 günlük ({_fmt_num(last_sma20, unit)}) hem de 50 günlük ({_fmt_num(last_sma50, unit)}) ortalamanın üzerinde hareket ediyor."
            trend_edu = "Fiyatın kısa ve uzun vadeli ortalamaların üzerinde kalması, alıcıların piyasada kontrolü elinde tuttuğunu gösterir. Bu düzende geri çekilmelerde ortalamalar genellikle 'dinamik destek' gibi çalışabilir."
        elif price < last_sma20 and price < last_sma50 and last_sma20 < last_sma50:
            score -= 18
            trend_label = "Belirgin Düşüş Trendi"
            trend_tone = "bearish"
            factors.append({"label": "Trend & Ortalamalar", "delta": -18, "note": "Fiyat SMA20 ve SMA50 altında; satıcılı dizilim sürüyor."})
            trend_now = f"Fiyat ({_fmt_num(price, unit)}), hem SMA20 ({_fmt_num(last_sma20, unit)}) hem de SMA50 ({_fmt_num(last_sma50, unit)}) seviyesinin altında."
            trend_edu = "Düşüş trendinde tepki yükselişleri genellikle hareketli ortalamalara çarptığında satışla karşılaşır. Deneyimli yatırımcılar düşen trend kırılmadan aceleci işlem yapmamaya dikkat eder."
        elif price > last_sma20 and price <= last_sma50:
            score += 5
            trend_label = "Toparlanma Denemesi"
            trend_tone = "neutral"
            factors.append({"label": "Trend & Ortalamalar", "delta": +5, "note": "Kısa vadeli SMA20 aşıldı, ancak ana eşik SMA50 henüz geçilemedi."})
            trend_now = f"Fiyat kısa vadeli SMA20 ({_fmt_num(last_sma20, unit)}) üzerinde ama SMA50 ({_fmt_num(last_sma50, unit)}) altında."
            trend_edu = "Bu bir 'karar aşaması'dır. Kısa vadeli alıcılar devreye girse de gerçek trend dönüşü için fiyatın SMA50 üzerinde kalıcı kapanışlar yapması beklenir."
        elif price < last_sma20 and price >= last_sma50:
            score -= 4
            trend_label = "Yükseliş İçinde Düzeltme"
            trend_tone = "neutral"
            factors.append({"label": "Trend & Ortalamalar", "delta": -4, "note": "Fiyat kısa vadeli SMA20 altına sarktı fakat ana destek SMA50 korunuyor."})
            trend_now = f"Fiyat SMA20 ({_fmt_num(last_sma20, unit)}) altına indi ancak SMA50 ({_fmt_num(last_sma50, unit)}) hâlâ destek konumunda."
            trend_edu = "Sağlıklı yükseliş trendleri düz bir çizgi gibi gitmez; ara sıra kâr satışları (düzeltme) olur. SMA50 kırılmadıkça ana trend bozulmamış sayılır."
        else:
            trend_label = "Yatay / Kararsız"
            trend_tone = "neutral"
            factors.append({"label": "Trend & Ortalamalar", "delta": 0, "note": "Fiyat ve ortalamalar birbirine yakın; belirgin bir yön henüz oluşmadı."})
            trend_now = f"Fiyat ({_fmt_num(price, unit)}), SMA20 ({_fmt_num(last_sma20, unit)}) ve SMA50 ({_fmt_num(last_sma50, unit)}) ile iç içe seyrediyor."
            trend_edu = "Yatay piyasalarda yön belirsizdir. Kırılım gelene kadar destekten alıp dirençte izlemek veya beklemek yaygın bir yaklaşımdır."
    elif last_sma20 is not None:
        if price >= last_sma20:
            score += 8
            trend_label = "Kısa Vadeli Pozitif"
            trend_tone = "bullish"
            factors.append({"label": "Kısa Trend (SMA20)", "delta": +8, "note": "Fiyat 20 günlük ortalamanın üzerinde."})
            trend_now = f"Fiyat ({_fmt_num(price, unit)}), SMA20 ({_fmt_num(last_sma20, unit)}) üzerinde."
            trend_edu = "Daha net bir ana trend okuması için 50 günlük ortalama da oluşana kadar fiyat hareketleri takip edilir."
        else:
            score -= 8
            trend_label = "Kısa Vadeli Negatif"
            trend_tone = "bearish"
            factors.append({"label": "Kısa Trend (SMA20)", "delta": -8, "note": "Fiyat 20 günlük ortalamanın altında."})
            trend_now = f"Fiyat ({_fmt_num(price, unit)}), SMA20 ({_fmt_num(last_sma20, unit)}) altında."
            trend_edu = "Kısa vadede satıcılar baskın görünüyor. Ortalamanın üzerine dönüş ilk pozitif sinyal olacaktır."
    else:
        trend_label = "Veri Yetersiz"
        trend_tone = "neutral"
        trend_now = "Hareketli ortalamalar için yeterli mum verisi henüz yok."
        trend_edu = "Ortalamalar geçmiş fiyatlardan türetildiği için daha geniş zaman aralığı seçmek daha net bir resim verir."

    # 2. RSI Momentum
    if last_rsi is not None:
        if last_rsi >= 70:
            score -= 8
            rsi_tone = "bearish"
            factors.append({"label": "RSI (14)", "delta": -8, "note": f"RSI {last_rsi:.1f} ile aşırı alım bölgesinde (70 üstü): kısa vadeli soluklanma riski."})
            mom_now_rsi = f"RSI {last_rsi:.1f} seviyesinde (Aşırı Alım Bölgesi > 70)."
            mom_edu_rsi = "RSI'ın 70 üzerine çıkması 'artık kesin düşecek' demek değildir; çok güçlü trendlerde yüksek kalabilir. Ancak yeni girişlerde kâr satışı ve kısa vadeli düzeltme riskine dikkat edilir."
        elif last_rsi <= 30:
            score += 9
            rsi_tone = "bullish"
            factors.append({"label": "RSI (14)", "delta": +9, "note": f"RSI {last_rsi:.1f} ile aşırı satım bölgesinde (30 altı): tepki alımı ihtimali."})
            mom_now_rsi = f"RSI {last_rsi:.1f} seviyesinde (Aşırı Satım Bölgesi < 30)."
            mom_edu_rsi = "Aşırı satım, satışların çok hızlı gerçekleştiğini ve kısa vadede 'tepki alımı' gelebileceğini anlatır. Ancak düşen trendde ucuz görünen bir varlık daha da ucuzlayabileceği için dönüş teyidi aranır."
        elif 50 <= last_rsi < 70:
            score += 8
            rsi_tone = "bullish"
            factors.append({"label": "RSI (14)", "delta": +8, "note": f"RSI {last_rsi:.1f} ile sağlıklı pozitif bölgede (50–70)."})
            mom_now_rsi = f"RSI {last_rsi:.1f} ile dengeli ve pozitif bölgede."
            mom_edu_rsi = "RSI'ın 50 üzerinde ve 70'in altında olması, yükseliş ivmesinin 'aşırı ısınmadan' sağlıklı şekilde sürdüğünü gösteren klasik bir göstergedir."
        else:
            score -= 6
            rsi_tone = "bearish"
            factors.append({"label": "RSI (14)", "delta": -6, "note": f"RSI {last_rsi:.1f} ile 50 eşiğinin altında (zayıf momentum)."})
            mom_now_rsi = f"RSI {last_rsi:.1f} seviyesinde (50 altında, zayıf bölge)."
            mom_edu_rsi = "RSI 50'nin altındayken satış momentumu alımlardan daha güçlüdür. 50 çizgisinin yukarı aşılması güç kazanımı işareti olarak izlenir."
    else:
        rsi_tone = "neutral"
        mom_now_rsi = "RSI hesaplaması için en az 15 mum verisi gerekiyor."
        mom_edu_rsi = "RSI, son 14 gündeki yükseliş ve düşüş hızını 0–100 arasında ölçer."

    # 3. MACD Momentum
    if last_macd is not None and last_sig is not None and last_hist is not None:
        expanding = (prev_hist is not None) and (abs(last_hist) > abs(prev_hist))
        if last_macd > last_sig:
            delta_m = 11 if expanding else 6
            score += delta_m
            macd_text = (
                f"MACD çizgisi sinyal çizgisinin üzerinde ve histogram büyüyor ({last_hist:+.2f}); alım ivmesi güçleniyor."
                if expanding
                else f"MACD çizgisi sinyal çizgisinin üzerinde ancak histogram daralıyor ({last_hist:+.2f}); yükseliş hızı yavaşlıyor."
            )
            factors.append({"label": "MACD (12,26,9)", "delta": delta_m, "note": macd_text})
        else:
            delta_m = -11 if expanding else -6
            score += delta_m
            macd_text = (
                f"MACD çizgisi sinyal çizgisinin altında ve negatif histogram açılıyor ({last_hist:+.2f}); satış baskısı artıyor."
                if expanding
                else f"MACD sinyal altında ama negatif histogram küçülüyor ({last_hist:+.2f}); satış hızı kesiliyor olabilir."
            )
            factors.append({"label": "MACD (12,26,9)", "delta": delta_m, "note": macd_text})
    else:
        macd_text = "MACD için yeterli geçmiş veri oluşmadığından yorumlanamadı."

    mom_now = f"{mom_now_rsi} {macd_text}"
    mom_edu = mom_edu_rsi + " MACD çizgisinin sinyal çizgisini aşağıdan yukarı kesmesi momentum dönüşü olarak takip edilir; ancak yatay piyasalarda yanıltıcı sinyaller üretebilir."
    mom_tone = "bullish" if (last_macd is not None and last_sig is not None and last_macd > last_sig and (last_rsi or 50) >= 48) else (
        "bearish" if (last_macd is not None and last_sig is not None and last_macd < last_sig and (last_rsi or 50) <= 52) else rsi_tone
    )

    # 4. Hacim & İlgi
    day_change = full_closes[vi] - full_closes[vi - 1] if len(full_closes) >= 1 - vi else 0
    if vol_ratio is not None and vol_ratio > 0:
        if vol_ratio >= 1.35:
            if day_change >= 0:
                score += 7
                factors.append({"label": "Hacim Onayı", "delta": +7, "note": f"Hacim 20 gün ortalamasının {vol_ratio:.1f} katı ve fiyat yukarı gitti (güçlü katılım)."})
                vol_now = f"İşlem hacmi ortalamanın {vol_ratio:.1f} katına çıktı; yükseliş yüksek katılımla destekleniyor."
                vol_tone = "bullish"
            else:
                score -= 7
                factors.append({"label": "Hacim Onayı", "delta": -7, "note": f"Hacim 20 gün ortalamasının {vol_ratio:.1f} katı ve fiyat düştü (yoğun satış)."})
                vol_now = f"İşlem hacmi ortalamanın {vol_ratio:.1f} katı; düşüşün arkasında belirgin satış baskısı var."
                vol_tone = "bearish"
            vol_edu = "Yüksek hacim, fiyat hareketine büyük oyuncuların da katıldığını gösterir. Hacimli kırılımlar, düşük hacimli hareketlere kıyasla çok daha güvenilir kabul edilir."
        elif vol_ratio <= 0.70:
            vol_now = f"Hacim ortalamanın oldukça altında ({vol_ratio:.2f}x); piyasa temkinli ve bekleyişte."
            vol_edu = "Düşük hacimli yükseliş veya düşüşler genellikle kalıcı olmakta zorlanır. Net bir yön için yatırımcıların işlem iştahının artması beklenir."
            vol_tone = "neutral"
        else:
            vol_now = f"İşlem hacmi normal seviyede (20 günlük ortalamanın {vol_ratio:.2f} katı)."
            vol_edu = "Hacim, fiyatın 'yakıtı' gibidir. Fiyat bir direnci aşarken hacmin de ortalamanın üzerine çıkıp çıkmadığını kontrol etmek önemli bir okuma alışkanlığıdır."
            vol_tone = "neutral"
    else:
        vol_now = "Bu varlık türünde (ör. spot döviz) merkezi tekil işlem hacmi raporlanmaz."
        vol_edu = "Döviz pariteleri bankalar arası (tezgâh üstü) piyasada işlem gördüğü için tek bir borsa hacmi yerine fiyat hareketi, mum boyu ve haber akışı birlikte okunur."
        vol_tone = "neutral"

    if vi == -2 and vol_ratio:
        vol_now = f"Son tamamlanan gün ({full_candles[vi]['date']}): " + vol_now

    # 5. Bollinger & Destek/Direnç & Volatilite
    bb_note = ""
    if last_bb_up is not None and last_bb_lo is not None:
        band_width = (last_bb_up - last_bb_lo) / max(price, 1e-6) * 100.0
        if price >= last_bb_up:
            bb_note = f"Fiyat üst Bollinger bandına ({_fmt_num(last_bb_up, unit)}) temas etti/üzerinde: kısa vadede gerilmiş olabilir."
            score -= 3
            factors.append({"label": "Bollinger Konumu", "delta": -3, "note": "Fiyat üst banda dayanmış durumda; kısa vadeli oynaklık ve kâr satışı riski."})
        elif price <= last_bb_lo:
            bb_note = f"Fiyat alt Bollinger bandına ({_fmt_num(last_bb_lo, unit)}) yakın: sert satış sonrası band içine dönüş beklenebilir."
            score += 3
            factors.append({"label": "Bollinger Konumu", "delta": +3, "note": "Fiyat alt bandı test ediyor; bant içine dönüş izlenmeli."})
        elif band_width < 7.0:
            bb_note = f"Bollinger bantları daralmış durumda (%{band_width:.1f}): genellikle sert bir yön kırılımının öncüsüdür."
        else:
            bb_note = f"Fiyat Bollinger bantlarının (alt: {_fmt_num(last_bb_lo, unit)}, üst: {_fmt_num(last_bb_up, unit)}) olağan aralığında."

    sr_now = (
        f"En yakın destek {_fmt_num(nearest_sup, unit)} (%{abs(dist_sup_pct):.1f} aşağıda), "
        f"en yakın direnç {_fmt_num(nearest_res, unit)} (%{abs(dist_res_pct):.1f} yukarıda). {bb_note}"
    ).strip()
    vol_text_extra = f" Yıllıklandırılmış oynaklık yaklaşık %{ann_vol:.1f}." if ann_vol is not None else ""
    sr_edu = (
        "Destek, alıcıların daha önce güçlü şekilde devreye girdiği bölgedir; direnç ise satıcıların fiyatı geri çevirdiği bölgedir."
        + vol_text_extra
        + " Bir direnç hacimli aşılırsa eski direnç çoğu zaman yeni desteğe dönüşür."
    )

    # Formasyon puan etkisi (son 3 mum içindeyse)
    if patterns:
        latest_pat = patterns[-1]
        if latest_pat["index"] >= len(display_candles) - 4:
            if latest_pat["bias"] == "bullish":
                score += 4
                factors.append({"label": f"Mum Formasyonu ({latest_pat['name']})", "delta": +4, "note": "Son mumlarda pozitif dönüş/güç sinyali."})
            elif latest_pat["bias"] == "bearish":
                score -= 4
                factors.append({"label": f"Mum Formasyonu ({latest_pat['name']})", "delta": -4, "note": "Son mumlarda temkinli/satıcılı mum yapısı."})

    score = max(5, min(95, int(round(score))))
    if score >= 70:
        verdict = "Güçlü Pozitif Teknik Görünüm"
        verdict_tone = "bullish"
        headline = f"{meta['name']} için trend ve momentum göstergelerinin büyük kısmı alıcıların güçlü olduğunu işaret ediyor; ancak aşırı ısınma ve destek seviyeleri takip edilmeli."
    elif score >= 58:
        verdict = "Ilımlı Pozitif / Yapıcı"
        verdict_tone = "bullish"
        headline = f"{meta['name']} genel olarak olumlu tarafta, fakat tek bir indikatöre değil direnç kırılımına ve hacim onayına bakmak sağlıklı olur."
    elif score >= 44:
        verdict = "Nötr / Kararsız Bölge"
        verdict_tone = "neutral"
        headline = f"{meta['name']} için sinyaller karışık görünüyor. Bu tip dönemlerde yön netleşene kadar destek-direnç bandını izlemek öğretici bir pratiktir."
    elif score >= 32:
        verdict = "Temkinli / Zayıf Görünüm"
        verdict_tone = "bearish"
        headline = f"{meta['name']} tarafında satış baskısı ve zayıf momentum öne çıkıyor. Dönüş sinyali (ör. ortalama üstü kapanış veya hacimli tepki) görülmeden acele edilmez."
    else:
        verdict = "Belirgin Negatif Baskı"
        verdict_tone = "bearish"
        headline = f"{meta['name']} düşüş eğiliminde. Böyle tablolarda aşırı satım tepkileri gelse bile ana trendin dönüp dönmediğini kontrol etmek esastır."

    # En dikkat çekici 3 öğrenme ipucu
    lessons_tip = []
    if last_rsi is not None and last_rsi >= 70:
        lessons_tip.append("RSI 70 üzerindeyken yükseliş sürüyor olsa bile 'FOMO' (kaçırma korkusu) ile hareket etmek yerine geri çekilmeleri izlemek risk yönetimidir.")
    elif last_rsi is not None and last_rsi <= 30:
        lessons_tip.append("RSI 30 altındayken 'çok düştü' tek başına alım gerekçesi değildir; bir destek seviyesinde yeşil mum ve hacim teyidi aranır.")
    else:
        lessons_tip.append("Aynı anda Trend (SMA), Momentum (RSI/MACD) ve Hacim birbirini onayladığında okuma güvenilirliği belirgin şekilde artar.")
    if dist_res_pct is not None and abs(dist_res_pct) <= 3.0:
        lessons_tip.append(f"Fiyat {_fmt_num(nearest_res, unit)} direncine çok yakın. Bu seviyede satış mı geliyor yoksa hacimli kırılım mı oluyor, canlı olarak gözlemle!")
    if dist_sup_pct is not None and abs(dist_sup_pct) <= 3.0:
        lessons_tip.append(f"Fiyat {_fmt_num(nearest_sup, unit)} desteğini test etmeye yakın. Destek çalışırsa tepki, kırılırsa bir alt bölge gündeme gelir.")
    if ann_vol is not None and ann_vol >= 38:
        lessons_tip.append(f"Bu varlığın oynaklığı yüksek (%{ann_vol:.1f}). Yüksek dalgalanma hem fırsat hem de sert ters hareket riski anlamına gelir.")

    return {
        "score": score,
        "verdict": verdict,
        "verdict_tone": verdict_tone,
        "headline": headline,
        "period_change_pct": period_change_pct,
        "factors": factors,
        "metrics": {
            "sma20": last_sma20,
            "sma50": last_sma50,
            "ema20": last_ema20,
            "rsi14": last_rsi,
            "macd": last_macd,
            "macd_signal": last_sig,
            "macd_hist": last_hist,
            "bb_upper": last_bb_up,
            "bb_lower": last_bb_lo,
            "vol_ratio": round(vol_ratio, 2) if vol_ratio is not None else None,
            "annual_volatility": ann_vol,
            "nearest_support": nearest_sup,
            "nearest_resistance": nearest_res,
            "period_low": sr["period_low"],
            "period_high": sr["period_high"],
            "dist_support_pct": dist_sup_pct,
            "dist_resistance_pct": dist_res_pct,
        },
        "series": {
            "sma20": sma20,
            "sma50": sma50,
            "ema20": ema20,
            "rsi14": rsi,
            "macd": macd,
            "macd_signal": signal,
            "macd_hist": hist,
            "bb_upper": bb_upper,
            "bb_middle": bb_middle,
            "bb_lower": bb_lower,
            "vol_sma20": vol_sma20,
        },
        "pillars": [
            {
                "id": "trend",
                "title": "1. Trend & Hareketli Ortalamalar",
                "badge": trend_label,
                "tone": trend_tone,
                "now": trend_now,
                "edu": trend_edu,
                "term": "Hareketli Ortalama (SMA/EMA)",
            },
            {
                "id": "momentum",
                "title": "2. Momentum (RSI & MACD)",
                "badge": f"RSI {last_rsi:.1f}" if last_rsi is not None else "Hesaplanıyor",
                "tone": mom_tone,
                "now": mom_now,
                "edu": mom_edu,
                "term": "RSI",
            },
            {
                "id": "volume",
                "title": "3. Hacim & Piyasa İlgisi",
                "badge": f"{vol_ratio:.2f}x Ortalama" if vol_ratio is not None else "Hacim Yok",
                "tone": vol_tone,
                "now": vol_now,
                "edu": vol_edu,
                "term": "İşlem Hacmi",
            },
            {
                "id": "levels",
                "title": "4. Destek, Direnç & Volatilite",
                "badge": f"Oynaklık %{ann_vol:.0f}" if ann_vol is not None else "Bant Analizi",
                "tone": "neutral",
                "now": sr_now,
                "edu": sr_edu,
                "term": "Destek ve Direnç",
            },
        ],
        "patterns": list(reversed(patterns)),
        "tips": lessons_tip,
        "supports": sr["supports"],
        "resistances": sr["resistances"],
    }


def generate_macro_summary(overview_items):
    """Ana piyasa kartlarını birlikte okuyup günün büyük resim yorumunu üretir."""
    by_sym = {item["symbol"]: item for item in overview_items}

    bist = by_sym.get("XU100.IS")
    sp500 = by_sym.get("^GSPC")
    nasdaq = by_sym.get("^IXIC")
    usdtry = by_sym.get("TRY=X")
    gold = by_sym.get("GC=F")
    btc = by_sym.get("BTC-USD")

    points = []
    risk_score = 0

    if sp500 and nasdaq:
        avg_us = (sp500["change_pct"] + nasdaq["change_pct"]) / 2.0
        if avg_us >= 0.4:
            risk_score += 2
            points.append({
                "title": "Küresel Risk İştahı (ABD)",
                "tone": "bullish",
                "text": f"S&P 500 ({sp500['change_pct']:+.2f}%) ve Nasdaq ({nasdaq['change_pct']:+.2f}%) pozitif. Küresel yatırımcıların riskli varlıklara (hisse senetlerine) iştahı yüksek görünüyor.",
            })
        elif avg_us <= -0.4:
            risk_score -= 2
            points.append({
                "title": "Küresel Risk İştahı (ABD)",
                "tone": "bearish",
                "text": f"S&P 500 ({sp500['change_pct']:+.2f}%) ve Nasdaq ({nasdaq['change_pct']:+.2f}%) satıcılı. Riskten kaçış eğilimi diğer borsalar üzerinde de temkinli hava yaratabilir.",
            })
        else:
            points.append({
                "title": "Küresel Risk İştahı (ABD)",
                "tone": "neutral",
                "text": f"ABD endeksleri dengeli (S&P 500 {sp500['change_pct']:+.2f}%, Nasdaq {nasdaq['change_pct']:+.2f}%). Piyasalar yeni veri veya haber akışı bekliyor.",
            })

    if bist and usdtry:
        real_bist_usd = bist["change_pct"] - usdtry["change_pct"]
        points.append({
            "title": "BIST 100 & Dolar Etkisi",
            "tone": "bullish" if real_bist_usd > 0.2 else ("bearish" if real_bist_usd < -0.2 else "neutral"),
            "text": (
                f"BIST 100 TL bazında {bist['change_pct']:+.2f}%, USD/TRY ise {usdtry['change_pct']:+.2f}% hareket etti. "
                f"Yaklaşık dolar bazlı değişim {real_bist_usd:+.2f}%. Borsayı yalnızca TL olarak değil, dolar bazlı da okumak gerçek getiriyi görmeni sağlar!"
            ),
        })
        if bist["change_pct"] > 0.3:
            risk_score += 1
        elif bist["change_pct"] < -0.3:
            risk_score -= 1

    if gold:
        if gold["change_pct"] >= 0.45:
            risk_score -= 1
            points.append({
                "title": "Güvenli Liman (Altın)",
                "tone": "neutral",
                "text": f"Altın ONS {gold['change_pct']:+.2f}% yükseliyor. Altın güçlü yükseldiğinde yatırımcıların enflasyon, jeopolitik risk veya faiz beklentisine karşı korunma aradığını düşünebiliriz.",
            })
        elif gold["change_pct"] <= -0.45:
            points.append({
                "title": "Güvenli Liman (Altın)",
                "tone": "neutral",
                "text": f"Altın ONS {gold['change_pct']:+.2f}% geriliyor. Güvenli liman talebindeki gevşeme çoğu zaman güçlü dolar veya artan risk iştahıyla birlikte görülür.",
            })
        else:
            points.append({
                "title": "Güvenli Liman (Altın)",
                "tone": "neutral",
                "text": f"Altın ONS yatay ({gold['change_pct']:+.2f}%). Defansif tarafta belirgin bir panik ya da coşku fiyatlaması yok.",
            })

    if btc:
        if btc["change_pct"] >= 1.5:
            risk_score += 1
            points.append({
                "title": "Likidite Barometresi (Bitcoin)",
                "tone": "bullish",
                "text": f"Bitcoin {btc['change_pct']:+.2f}% ile güçlü yukarı hareket ediyor; yüksek riskli varlıklarda canlılık dikkat çekiyor.",
            })
        elif btc["change_pct"] <= -1.5:
            risk_score -= 1
            points.append({
                "title": "Likidite Barometresi (Bitcoin)",
                "tone": "bearish",
                "text": f"Bitcoin {btc['change_pct']:+.2f}% düşüşte. Kripto piyasası oynaklığı yüksek olduğu için sert risk iştahı değişimlerini ilk hisseden alanlardan biridir.",
            })

    if risk_score >= 2:
        mood = "Risk İştahı Yüksek (Risk-On)"
        mood_tone = "bullish"
        summary = "Küresel ve yerel tablo bugün görece iyimser. Bunu okurken yine de tek bir güne değil, birkaç günlük trende ve işlem hacmine odaklanmak gerekir."
    elif risk_score <= -2:
        mood = "Temkinli / Savunmacı Hava (Risk-Off)"
        mood_tone = "bearish"
        summary = "Endekslerde satış baskısı veya güvenli liman arayışı öne çıkıyor. Bu dönemlerde yatırımcılar genellikle riski azaltır ve ana destek seviyelerini izler."
    else:
        mood = "Dengeli / Seçici Piyasa"
        mood_tone = "neutral"
        summary = "Farklı varlık sınıfları karma sinyaller veriyor. Böyle günlerde endeksin genelinden çok, güçlü bilançolu ve kendi trendini koruyan hisseler ayrışır."

    return {
        "mood": mood,
        "mood_tone": mood_tone,
        "summary": summary,
        "points": points,
    }
