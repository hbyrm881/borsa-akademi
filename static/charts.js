/* BorsaAkademi - Saf HTML5 Canvas yüksek DPI grafik motoru */

(function (global) {
  function fmtPrice(val, unit) {
    if (val === null || val === undefined || isNaN(val)) return "—";
    const abs = Math.abs(val);
    const digits = abs >= 1000 ? 0 : abs >= 1 ? 2 : 4;
    const s = val.toLocaleString("tr-TR", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    if (unit === "$") return "$" + s;
    if (unit === "₺") return "₺" + s;
    return s;
  }

  function fmtDateShort(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
    const m = parseInt(parts[1], 10) - 1;
    return `${parseInt(parts[2], 10)} ${months[m] || parts[1]}`;
  }

  function setupCanvas(canvas) {
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(Math.round(rect.width), 100);
    const h = Math.max(Math.round(rect.height), 60);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawSparkline(canvas, values, tone) {
    if (!canvas || !values || values.length < 2) return;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pad = 3;
    const color = tone === "up" ? "#10b981" : tone === "down" ? "#ef4444" : "#f59e0b";

    const pts = values.map((v, i) => ({
      x: (i / (values.length - 1)) * (w - pad * 2) + pad,
      y: h - pad - ((v - min) / span) * (h - pad * 2),
    }));

    // Yumuşak alan gradyanı
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, tone === "up" ? "rgba(16,185,129,0.28)" : tone === "down" ? "rgba(239,68,68,0.28)" : "rgba(245,158,11,0.25)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.beginPath();
    ctx.moveTo(pts[0].x, h);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Çizgi
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.75;
    ctx.stroke();
  }

  function drawLineSeries(ctx, arr, xFor, yFor, color, width, dash) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.6;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v === null || v === undefined || isNaN(v)) {
        started = false;
        continue;
      }
      const x = xFor(i);
      const y = yFor(v);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawMainChart(canvas, payload, options, hoverIdx) {
    if (!canvas || !payload || !payload.candles || !payload.candles.length) return null;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    const candles = payload.candles;
    const series = (payload.analysis && payload.analysis.series) || {};
    const unit = (payload.meta && payload.meta.unit) || "";
    const n = candles.length;

    const padLeft = 14;
    const padRight = 78;
    const padTop = 22;
    const padBottom = 28;
    const plotW = Math.max(w - padLeft - padRight, 60);
    const hasVol = options.volume && candles.some((c) => c.volume > 0);
    const volH = hasVol ? Math.round((h - padTop - padBottom) * 0.2) : 0;
    const priceH = h - padTop - padBottom - (hasVol ? volH + 8 : 0);

    // Min / Max hesapla
    let minP = Infinity;
    let maxP = -Infinity;
    for (let i = 0; i < n; i++) {
      if (candles[i].low < minP) minP = candles[i].low;
      if (candles[i].high > maxP) maxP = candles[i].high;
      if (options.bollinger && series.bb_upper && series.bb_upper[i] != null) {
        if (series.bb_upper[i] > maxP) maxP = series.bb_upper[i];
        if (series.bb_lower[i] < minP) minP = series.bb_lower[i];
      }
      if (options.sma20 && series.sma20 && series.sma20[i] != null) {
        if (series.sma20[i] > maxP) maxP = series.sma20[i];
        if (series.sma20[i] < minP) minP = series.sma20[i];
      }
      if (options.sma50 && series.sma50 && series.sma50[i] != null) {
        if (series.sma50[i] > maxP) maxP = series.sma50[i];
        if (series.sma50[i] < minP) minP = series.sma50[i];
      }
    }
    if (!isFinite(minP) || !isFinite(maxP)) return null;
    const padVal = (maxP - minP) * 0.08 || maxP * 0.02 || 1;
    minP -= padVal;
    maxP += padVal;
    const spanP = maxP - minP || 1;

    const stepX = plotW / n;
    const candleW = Math.max(2, Math.min(11, stepX * 0.68));
    const xFor = (i) => padLeft + i * stepX + stepX / 2;
    const yFor = (val) => padTop + (1 - (val - minP) / spanP) * priceH;

    // Arka plan yatay ızgara çizgileri
    const gridLines = 5;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.11)";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#7e8ea8";
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let g = 0; g <= gridLines; g++) {
      const frac = g / gridLines;
      const y = padTop + frac * priceH;
      const val = maxP - frac * spanP;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.fillText(fmtPrice(val, unit), padLeft + plotW + 7, y);
    }

    // Dikey tarih etiketleri
    const labelCount = Math.min(6, n);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let k = 0; k < labelCount; k++) {
      const idx = Math.round((k / Math.max(labelCount - 1, 1)) * (n - 1));
      const x = xFor(idx);
      ctx.fillStyle = "#7e8ea8";
      ctx.fillText(fmtDateShort(candles[idx].date), x, h - padBottom + 8);
    }

    // Bollinger Bantları dolgusu
    if (options.bollinger && series.bb_upper && series.bb_lower) {
      ctx.save();
      ctx.beginPath();
      let first = -1;
      for (let i = 0; i < n; i++) {
        if (series.bb_upper[i] != null && series.bb_lower[i] != null) {
          if (first === -1) {
            first = i;
            ctx.moveTo(xFor(i), yFor(series.bb_upper[i]));
          } else {
            ctx.lineTo(xFor(i), yFor(series.bb_upper[i]));
          }
        }
      }
      for (let i = n - 1; i >= 0; i--) {
        if (series.bb_upper[i] != null && series.bb_lower[i] != null) {
          ctx.lineTo(xFor(i), yFor(series.bb_lower[i]));
        }
      }
      if (first !== -1) {
        ctx.closePath();
        ctx.fillStyle = "rgba(167, 139, 250, 0.08)";
        ctx.fill();
      }
      ctx.restore();
      drawLineSeries(ctx, series.bb_upper, xFor, yFor, "rgba(167, 139, 250, 0.72)", 1.2, [4, 3]);
      drawLineSeries(ctx, series.bb_lower, xFor, yFor, "rgba(167, 139, 250, 0.72)", 1.2, [4, 3]);
    }

    // Destek / Direnç seviyeleri
    if (options.sr && payload.analysis) {
      const drawLevel = (lv, color, tag) => {
        if (lv == null || lv < minP || lv > maxP) return;
        const y = yFor(lv);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = "bold 10px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(`${tag} ${fmtPrice(lv, unit)}`, padLeft + 5, y - 2);
        ctx.restore();
      };
      (payload.analysis.supports || []).forEach((s, idx) =>
        drawLevel(s, "rgba(52, 211, 153, 0.78)", idx === 0 ? "Destek" : "Alt Destek")
      );
      (payload.analysis.resistances || []).forEach((r, idx) =>
        drawLevel(r, "rgba(251, 113, 133, 0.78)", idx === 0 ? "Direnç" : "Üst Direnç")
      );
    }

    // Hacim çubukları
    if (hasVol) {
      const maxVol = Math.max(...candles.map((c) => c.volume || 0), 1);
      const volBaseY = h - padBottom;
      for (let i = 0; i < n; i++) {
        const c = candles[i];
        const vh = Math.max(1, ((c.volume || 0) / maxVol) * volH);
        const x = xFor(i);
        ctx.fillStyle = c.close >= c.open ? "rgba(16, 185, 129, 0.30)" : "rgba(239, 68, 68, 0.30)";
        ctx.fillRect(x - candleW / 2, volBaseY - vh, candleW, vh);
      }
      // İnce ayraç çizgisi
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.beginPath();
      ctx.moveTo(padLeft, volBaseY - volH - 4);
      ctx.lineTo(padLeft + plotW, volBaseY - volH - 4);
      ctx.stroke();
    }

    // Mumlar (Candlesticks)
    for (let i = 0; i < n; i++) {
      const c = candles[i];
      const x = xFor(i);
      const isBull = c.close >= c.open;
      const col = isBull ? "#10b981" : "#ef4444";

      // Fitil
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, yFor(c.high));
      ctx.lineTo(x, yFor(c.low));
      ctx.stroke();

      // Gövde
      const yOpen = yFor(c.open);
      const yClose = yFor(c.close);
      const top = Math.min(yOpen, yClose);
      const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
      ctx.fillStyle = col;
      ctx.fillRect(x - candleW / 2, top, candleW, bodyH);
    }

    // Hareketli Ortalamalar
    if (options.sma20 && series.sma20) {
      drawLineSeries(ctx, series.sma20, xFor, yFor, "#38bdf8", 1.75);
    }
    if (options.sma50 && series.sma50) {
      drawLineSeries(ctx, series.sma50, xFor, yFor, "#f59e0b", 1.75);
    }

    // Son fiyat çizgisi & sağ etiket
    const lastC = candles[n - 1];
    const lastY = yFor(lastC.close);
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(padLeft, lastY);
    ctx.lineTo(padLeft + plotW, lastY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = lastC.close >= lastC.open ? "#10b981" : "#ef4444";
    ctx.fillRect(padLeft + plotW + 2, lastY - 9, padRight - 6, 18);
    ctx.fillStyle = "#061014";
    ctx.font = "bold 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(fmtPrice(lastC.close, unit), padLeft + plotW + 6, lastY);
    ctx.restore();

    // Formasyon işaretleri
    if (payload.analysis && payload.analysis.patterns) {
      payload.analysis.patterns.forEach((p) => {
        if (p.index < 0 || p.index >= n) return;
        const c = candles[p.index];
        const x = xFor(p.index);
        const isBull = p.bias === "bullish";
        const y = isBull ? Math.min(padTop + priceH - 12, yFor(c.low) + 15) : Math.max(padTop + 10, yFor(c.high) - 15);
        ctx.save();
        ctx.fillStyle = isBull ? "rgba(16,185,129,0.22)" : p.bias === "bearish" ? "rgba(239,68,68,0.22)" : "rgba(245,158,11,0.22)";
        ctx.strokeStyle = isBull ? "#10b981" : p.bias === "bearish" ? "#ef4444" : "#f59e0b";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x - 11, y - 8, 22, 16, 4) : ctx.rect(x - 11, y - 8, 22, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#eef2f9";
        ctx.font = "bold 9px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.short || "●", x, y);
        ctx.restore();
      });
    }

    // Hover crosshair
    if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < n) {
      const hx = xFor(hoverIdx);
      const hy = yFor(candles[hoverIdx].close);
      ctx.save();
      ctx.strokeStyle = "rgba(226, 232, 240, 0.38)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, padTop);
      ctx.lineTo(hx, h - padBottom);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(padLeft, hy);
      ctx.lineTo(padLeft + plotW, hy);
      ctx.stroke();
      ctx.restore();
    }

    return { padLeft, plotW, stepX, n };
  }

  function drawOscillatorChart(canvas, payload, mode, hoverIdx) {
    if (!canvas || !payload || !payload.analysis || !payload.analysis.series) return;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    const series = payload.analysis.series;
    const n = payload.candles.length;
    const padLeft = 14;
    const padRight = 78;
    const padTop = 14;
    const padBottom = 18;
    const plotW = Math.max(w - padLeft - padRight, 60);
    const plotH = h - padTop - padBottom;
    const stepX = plotW / n;
    const xFor = (i) => padLeft + i * stepX + stepX / 2;

    if (mode === "rsi") {
      const rsi = series.rsi14 || [];
      const yFor = (v) => padTop + (1 - v / 100) * plotH;

      // 30-70 hafif bölge
      ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
      ctx.fillRect(padLeft, yFor(70), plotW, yFor(30) - yFor(70));
      // Aşırı alım 70-100
      ctx.fillStyle = "rgba(239, 68, 68, 0.07)";
      ctx.fillRect(padLeft, yFor(100), plotW, yFor(70) - yFor(100));
      // Aşırı satım 0-30
      ctx.fillStyle = "rgba(16, 185, 129, 0.07)";
      ctx.fillRect(padLeft, yFor(30), plotW, yFor(0) - yFor(30));

      [30, 50, 70].forEach((lv) => {
        const y = yFor(lv);
        ctx.save();
        ctx.strokeStyle = lv === 70 ? "rgba(239,68,68,0.45)" : lv === 30 ? "rgba(16,185,129,0.45)" : "rgba(148,163,184,0.22)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#7e8ea8";
        ctx.font = "10.5px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(String(lv), padLeft + plotW + 8, y);
      });

      drawLineSeries(ctx, rsi, xFor, yFor, "#a78bfa", 2);
      const lastRsi = [...rsi].reverse().find((v) => v != null);
      if (lastRsi != null) {
        ctx.fillStyle = lastRsi >= 70 ? "#fca5a5" : lastRsi <= 30 ? "#6ee7b7" : "#c4b5fd";
        ctx.font = "bold 11px -apple-system, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`RSI(14): ${lastRsi.toFixed(1)}`, padLeft + 6, padTop + 8);
      }
    } else {
      const macd = series.macd || [];
      const sig = series.macd_signal || [];
      const hist = series.macd_hist || [];
      const all = [...macd, ...sig, ...hist].filter((v) => v != null);
      if (!all.length) {
        ctx.fillStyle = "#9aa7bd";
        ctx.font = "12px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("MACD için daha geniş bir zaman aralığı (3A/6A/1Y) seçin.", w / 2, h / 2);
        return;
      }
      const maxAbs = Math.max(...all.map((v) => Math.abs(v)), 0.0001) * 1.15;
      const yFor = (v) => padTop + (1 - (v + maxAbs) / (2 * maxAbs)) * plotH;

      // Sıfır çizgisi
      const y0 = yFor(0);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.beginPath();
      ctx.moveTo(padLeft, y0);
      ctx.lineTo(padLeft + plotW, y0);
      ctx.stroke();

      // Histogram
      const barW = Math.max(2, Math.min(8, stepX * 0.58));
      for (let i = 0; i < n; i++) {
        const hv = hist[i];
        if (hv == null) continue;
        const x = xFor(i);
        const yv = yFor(hv);
        ctx.fillStyle = hv >= 0 ? "rgba(16, 185, 129, 0.55)" : "rgba(239, 68, 68, 0.55)";
        ctx.fillRect(x - barW / 2, Math.min(y0, yv), barW, Math.max(1.5, Math.abs(yv - y0)));
      }

      drawLineSeries(ctx, macd, xFor, yFor, "#38bdf8", 1.7);
      drawLineSeries(ctx, sig, xFor, yFor, "#f59e0b", 1.5);

      ctx.fillStyle = "#7e8ea8";
      ctx.font = "10.5px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(maxAbs.toFixed(2), padLeft + plotW + 6, padTop + 4);
      ctx.fillText("0", padLeft + plotW + 6, y0);
      ctx.fillText((-maxAbs).toFixed(2), padLeft + plotW + 6, padTop + plotH - 4);
    }

    if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < n) {
      const hx = xFor(hoverIdx);
      ctx.save();
      ctx.strokeStyle = "rgba(226, 232, 240, 0.32)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, padTop);
      ctx.lineTo(hx, h - padBottom);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCandleLab(canvas, o, h, l, c) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const ht = canvas.height;
    ctx.clearRect(0, 0, w, ht);

    const minV = 45;
    const maxV = 155;
    const yFor = (v) => 22 + (1 - (v - minV) / (maxV - minV)) * (ht - 44);
    const cx = w / 2 - 20;
    const isBull = c >= o;
    const col = Math.abs(c - o) <= 2 ? "#f59e0b" : isBull ? "#10b981" : "#ef4444";

    // Rehber çizgiler
    const guide = (val, label, alignRight) => {
      const y = yFor(val);
      ctx.save();
      ctx.strokeStyle = "rgba(148,163,184,0.25)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(alignRight ? w - 95 : 70, y);
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "11px -apple-system, sans-serif";
      ctx.textAlign = alignRight ? "left" : "right";
      ctx.textBaseline = "middle";
      ctx.fillText(`${label}: ${val}`, alignRight ? w - 90 : 64, y);
      ctx.restore();
    };

    guide(h, "Yüksek", true);
    guide(l, "Düşük", true);
    guide(o, "Açılış", false);
    guide(c, "Kapanış", false);

    // Fitil
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, yFor(h));
    ctx.lineTo(cx, yFor(l));
    ctx.stroke();

    // Gövde
    const top = Math.min(yFor(o), yFor(c));
    const bodyH = Math.max(4, Math.abs(yFor(c) - yFor(o)));
    ctx.fillStyle = col;
    ctx.fillRect(cx - 28, top, 56, bodyH);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 28, top, 56, bodyH);
  }

  function drawQuizChart(canvas, kind) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0c1322";
    ctx.fillRect(0, 0, w, h);

    if (kind === "hammer") {
      // Düşüş sonrası çekiç
      const bars = [
        [100, 102, 88, 90], [90, 92, 78, 80], [80, 82, 68, 70], [70, 72, 60, 62],
        [63, 66, 36, 65],
      ];
      const yFor = (v) => 16 + (1 - (v - 28) / 80) * (h - 32);
      bars.forEach(([o, hi, lo, cl], i) => {
        const x = 65 + i * 52;
        const col = cl >= o ? "#10b981" : "#ef4444";
        ctx.strokeStyle = col; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x, yFor(hi)); ctx.lineTo(x, yFor(lo)); ctx.stroke();
        ctx.fillStyle = col;
        const t = Math.min(yFor(o), yFor(cl)), bh = Math.max(4, Math.abs(yFor(cl) - yFor(o)));
        ctx.fillRect(x - 10, t, 20, bh);
      });
      ctx.fillStyle = "#38bdf8"; ctx.font = "bold 12px sans-serif";
      ctx.fillText("← Uzun alt fitilli mum", 278, yFor(44));
    } else if (kind === "golden_cross") {
      const sma20 = [32, 34, 38, 46, 56, 68, 78, 86];
      const sma50 = [52, 51, 50, 50, 52, 55, 59, 64];
      const xFor = (i) => 35 + i * 48;
      const yFor = (v) => h - 18 - ((v - 25) / 70) * (h - 36);
      drawLineSeries(ctx, sma50, xFor, yFor, "#f59e0b", 2.5);
      drawLineSeries(ctx, sma20, xFor, yFor, "#38bdf8", 2.5);
      ctx.fillStyle = "#38bdf8"; ctx.font = "bold 11px sans-serif";
      ctx.fillText("SMA 20", 360, yFor(86));
      ctx.fillStyle = "#f59e0b";
      ctx.fillText("SMA 50", 360, yFor(64));
      ctx.strokeStyle = "#10b981"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(xFor(3.6), yFor(51), 11, 0, Math.PI * 2); ctx.stroke();
    } else if (kind === "rsi_overbought") {
      const yFor = (v) => 16 + (1 - v / 100) * (h - 32);
      ctx.fillStyle = "rgba(239,68,68,0.12)";
      ctx.fillRect(25, yFor(100), w - 50, yFor(70) - yFor(100));
      [30, 70].forEach((lv) => {
        ctx.strokeStyle = lv === 70 ? "#ef4444" : "#10b981";
        ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(25, yFor(lv)); ctx.lineTo(w - 25, yFor(lv)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#9aa7bd"; ctx.font = "11px monospace";
        ctx.fillText(lv, 6, yFor(lv) + 4);
      });
      const vals = [42, 48, 55, 61, 67, 73, 79, 82];
      drawLineSeries(ctx, vals, (i) => 45 + i * 48, yFor, "#a78bfa", 2.5);
      ctx.fillStyle = "#fca5a5"; ctx.font = "bold 12px sans-serif";
      ctx.fillText("RSI: 82", 345, yFor(82) - 8);
    } else if (kind === "volume_breakout") {
      const prices = [45, 48, 46, 50, 49, 50, 62, 68];
      const vols = [25, 22, 18, 28, 24, 26, 85, 76];
      const xFor = (i) => 45 + i * 46;
      const yRes = 56;
      ctx.strokeStyle = "#fb7185"; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(25, yRes); ctx.lineTo(w - 25, yRes); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fb7185"; ctx.font = "11px sans-serif";
      ctx.fillText("Direnç", 28, yRes - 5);
      drawLineSeries(ctx, prices, xFor, (v) => 110 - (v - 40) * 1.9, "#10b981", 2.4);
      vols.forEach((vl, i) => {
        ctx.fillStyle = i >= 6 ? "#10b981" : "rgba(148,163,184,0.4)";
        const bh = vl * 0.45;
        ctx.fillRect(xFor(i) - 10, h - 10 - bh, 20, bh);
      });
    }
  }

  global.BorsaCharts = {
    fmtPrice,
    fmtDateShort,
    drawSparkline,
    drawMainChart,
    drawOscillatorChart,
    drawCandleLab,
    drawQuizChart,
  };
})(window);
