/* BorsaAkademi - Ana SPA denetleyicisi */

(function () {
  const { fmtPrice, drawSparkline, drawMainChart, drawOscillatorChart, drawCandleLab, drawQuizChart } = window.BorsaCharts;
  const ACADEMY = window.BORSA_ACADEMY;

  const state = {
    tab: "markets",
    category: "all",
    overviewData: null,
    selectedSymbol: "XU100.IS",
    range: "3mo",
    oscMode: "rsi",
    overlays: { sma20: true, sma50: true, bollinger: false, sr: true, volume: true },
    chartPayload: null,
    chartLayout: null,
    hoverIdx: null,
    favorites: loadJSON("ba_favorites", ["XU100.IS", "THYAO.IS", "AAPL"]),
    completedLessons: loadJSON("ba_lessons_done", []),
    activeLessonId: ACADEMY.lessons[0].id,
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false,
    glossaryCat: "Tümü",
    glossaryQuery: "",
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  const $ = (id) => document.getElementById(id);

  function fmtPct(v) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    const sign = v > 0 ? "+" : "";
    return `${sign}${v.toFixed(2).replace(".", ",")}%`;
  }

  function toneClass(val) {
    if (val > 0.05) return "up";
    if (val < -0.05) return "down";
    return "flat";
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ============ NAVIGATION ============ */
  function switchTab(tabName) {
    state.tab = tabName;
    document.querySelectorAll(".nav-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
      if (b.dataset.tab === tabName) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 40;
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
    if (tabName === "markets" && state.chartPayload) {
      requestAnimationFrame(() => redrawCharts());
    }
    window.BorsaTemel.ac(tabName);
    if (tabName === "candles") window.BorsaMum.ac();
    if (tabName === "academy") {
      requestAnimationFrame(() => updateCandleLab());
    }
  }

  /* ============ API CALLS ============ */
  async function loadOverview(force = false) {
    const refreshBtn = $("refreshBtn");
    refreshBtn.classList.add("spinning");
    try {
      const res = await fetch(`/api/overview${force ? "?refresh=1" : ""}`);
      if (!res.ok) throw new Error("Sunucu hatası");
      const data = await res.json();
      state.overviewData = data;
      renderSourceStatus(data);
      renderCategoryFilters(data.categories || []);
      renderOverviewCards();
      renderMacro(data.macro);
      renderWatchlist();
      $("updatedAt").textContent = `Son güncelleme: ${data.updated_at}`;
    } catch (err) {
      $("sourceBadgeText").textContent = "Bağlantı Hatası";
      $("overviewGrid").innerHTML = `<div class="card">Veriler yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile (${escapeHtml(err.message)}).</div>`;
    } finally {
      refreshBtn.classList.remove("spinning");
    }
  }

  async function loadChart(symbol, range, force = false, scrollToChart = false) {
    state.selectedSymbol = symbol.toUpperCase();
    if (range) state.range = range;
    $("chartLoading").classList.remove("hidden");

    document.querySelectorAll(".ticker-card").forEach((el) => {
      el.classList.toggle("selected", el.dataset.symbol === state.selectedSymbol);
    });
    document.querySelectorAll(".wl-item").forEach((el) => {
      el.classList.toggle("active", el.dataset.symbol === state.selectedSymbol);
    });
    document.querySelectorAll("#rangeButtons .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.range === state.range);
    });

    try {
      const url = `/api/chart?symbol=${encodeURIComponent(state.selectedSymbol)}&range=${encodeURIComponent(state.range)}${force ? "&refresh=1" : ""}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sembol yüklenemedi");
      state.chartPayload = data;
      state.selectedSymbol = data.meta.symbol;
      state.hoverIdx = null;
      renderChartHeader(data);
      renderAnalysis(data);
      redrawCharts();
      if (scrollToChart) {
        $("chartSection").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (err) {
      // Eski sembolün grafiği yeni adın altında kalmasın: önceki sembole dön, hatayı söyle
      if (state.chartPayload) state.selectedSymbol = state.chartPayload.meta.symbol;
      $("selectedTip").textContent = `${err.message}${state.chartPayload ? ` Ekranda hâlâ ${state.chartPayload.meta.name} var.` : ""}`;
      if (scrollToChart) $("chartSection").scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      $("chartLoading").classList.add("hidden");
    }
  }

  /* ============ RENDERERS: MARKETS ============ */
  function renderSourceStatus(data) {
    const pill = $("sourceBadge");
    const txt = $("sourceBadgeText");
    const banner = $("demoBanner");
    pill.classList.remove("live", "demo");
    const missing = data.missing || [];
    const notes = [];
    if (Date.now() / 1000 - data.built > 10 * 3600) notes.push(`Dikkat: fiyatlar ${data.updated_at} tarihinden beri yenilenmedi.`);
    if (data.stale.length) notes.push(`Yenilenemediği için son bilinen fiyatı gösterilenler: ${data.stale.join(", ")}.`);
    if (missing.length) notes.push(`Verisi alınamadığı için gösterilmeyenler: ${missing.join(", ")}.`);
    $("missingBanner").classList.toggle("hidden", !notes.length);
    $("missingBanner").textContent = notes.join(" ");

    if (data.source === "live") {
      pill.classList.add("live");
      txt.textContent = "Saatlik Veri";
      banner.classList.add("hidden");
    } else if (data.source === "mixed") {
      pill.classList.add("live");
      txt.textContent = `Karma (${data.live_count}/${data.total_count} Canlı)`;
      banner.classList.add("hidden");
    } else {
      pill.classList.add("demo");
      txt.textContent = "Eğitim / Simülasyon";
      banner.classList.remove("hidden");
    }
  }

  function renderCategoryFilters(categories) {
    const bar = $("categoryFilters");
    bar.innerHTML = categories
      .map(
        (c) =>
          `<button class="filter-btn ${state.category === c.id ? "active" : ""}" data-cat="${c.id}">${escapeHtml(c.label)}</button>`
      )
      .join("");
    bar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        bar.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderOverviewCards();
      });
    });
  }

  function renderOverviewCards() {
    if (!state.overviewData) return;
    const grid = $("overviewGrid");
    const items = state.overviewData.overview.filter(
      (it) => state.category === "all" || it.category === state.category
    );
    grid.innerHTML = items
      .map((it) => {
        const cls = toneClass(it.change_pct);
        const sel = it.symbol === state.selectedSymbol ? "selected" : "";
        return `
          <div class="ticker-card ${sel}" data-symbol="${escapeHtml(it.symbol)}" title="${escapeHtml(it.tip)}">
            <div class="tc-top">
              <div>
                <div class="tc-name">${escapeHtml(it.name)}</div>
                <div class="tc-sym">${escapeHtml(it.symbol)}</div>
              </div>
              <span class="tc-badge ${cls} tabular">${fmtPct(it.change_pct)}</span>
            </div>
            <div class="tc-bottom">
              <div class="tc-price tabular">${fmtPrice(it.price, it.unit)}</div>
              <canvas class="spark-canvas" data-sym="${escapeHtml(it.symbol)}"></canvas>
            </div>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll(".ticker-card").forEach((card) => {
      card.addEventListener("click", () => loadChart(card.dataset.symbol, null, false, true));
    });

    items.forEach((it) => {
      const cv = grid.querySelector(`canvas[data-sym="${CSS.escape(it.symbol)}"]`);
      if (cv) drawSparkline(cv, it.sparkline, toneClass(it.change_pct));
    });
  }

  function renderMacro(macro) {
    if (!macro) return;
    $("macroMood").textContent = macro.mood;
    const badge = $("macroBadge");
    badge.className = `badge ${macro.mood_tone}`;
    badge.textContent = macro.mood_tone === "bullish" ? "Pozitif Hava" : macro.mood_tone === "bearish" ? "Temkinli Hava" : "Dengeli";
    $("macroSummary").textContent = macro.summary;
    $("macroPoints").innerHTML = (macro.points || [])
      .map(
        (p) => `
        <div class="macro-point ${p.tone}">
          <h4>${escapeHtml(p.title)}</h4>
          <p>${escapeHtml(p.text)}</p>
        </div>`
      )
      .join("");
  }

  function renderWatchlist() {
    if (!state.overviewData) return;
    const wrap = $("watchlist");
    const allItems = [...state.overviewData.others, ...state.overviewData.watchlist, ...state.overviewData.overview];
    const bySym = Object.fromEntries(allItems.map((i) => [i.symbol, i]));

    // Favorileri önce göster
    const ordered = [];
    const seen = new Set();
    state.favorites.forEach((sym) => {
      if (bySym[sym] && !seen.has(sym)) {
        ordered.push({ ...bySym[sym], fav: true });
        seen.add(sym);
      }
    });
    state.overviewData.watchlist.forEach((it) => {
      if (!seen.has(it.symbol)) {
        ordered.push({ ...it, fav: false });
        seen.add(it.symbol);
      }
    });

    wrap.innerHTML = ordered
      .map((it) => {
        const cls = toneClass(it.change_pct);
        const active = it.symbol === state.selectedSymbol ? "active" : "";
        return `
          <div class="wl-item ${active}" data-symbol="${escapeHtml(it.symbol)}">
            <div>
              <div class="wl-name">${it.fav ? "★ " : ""}${escapeHtml(it.name)}</div>
              <div class="wl-sym">${escapeHtml(it.symbol)} • ${escapeHtml(it.subtitle.split("•")[0].trim())}</div>
            </div>
            <div class="wl-price-col tabular">
              <div class="wl-price">${fmtPrice(it.price, it.unit)}</div>
              <div class="wl-chg chg-${cls}">${fmtPct(it.change_pct)}</div>
            </div>
          </div>
        `;
      })
      .join("");

    wrap.querySelectorAll(".wl-item").forEach((el) => {
      el.addEventListener("click", () => loadChart(el.dataset.symbol, null, false, true));
    });
  }

  function renderChartHeader(data) {
    const meta = data.meta;
    $("selectedName").textContent = meta.name;
    $("selectedSymbol").textContent = meta.symbol;
    $("selectedSubtitle").textContent = meta.subtitle + (data.exchange ? ` • ${data.exchange}` : "");
    const src = $("selectedSource");
    $("gotoBalanceBtn").classList.toggle("hidden", !(meta.symbol.endsWith(".IS") && !/^X/.test(meta.symbol)));
    src.textContent = `Veri: ${data.updated_at}`;
    src.className = `badge subtle ${data.source === "live" ? "bullish" : "neutral"}`;

    $("selectedPrice").textContent = fmtPrice(data.price, meta.unit);
    const chgEl = $("selectedChange");
    const cls = toneClass(data.change_pct);
    const sign = data.change > 0 ? "+" : "";
    chgEl.className = `price-change tabular chg-${cls}`;
    chgEl.textContent = `${sign}${fmtPrice(data.change, meta.unit)} (${fmtPct(data.change_pct)})`;

    const rangeNames = { "1mo": "1 Ay", "3mo": "3 Ay", "6mo": "6 Ay", "1y": "1 Yıl" };
    $("selectedPeriodChange").textContent = `${rangeNames[data.range] || data.range} değişim: ${fmtPct(data.analysis.period_change_pct)}`;
    $("selectedTip").innerHTML = `<strong>Ne İzliyorsun?</strong> ${escapeHtml(meta.tip)}`;

    const star = $("toggleWatchBtn");
    const isFav = state.favorites.includes(meta.symbol);
    star.classList.toggle("active", isFav);
    star.textContent = isFav ? "★" : "☆";
  }

  function renderAnalysis(data) {
    const a = data.analysis;
    const m = a.metrics;
    const unit = data.meta.unit;

    $("analysisVerdict").textContent = a.verdict;
    $("analysisHeadline").textContent = a.headline;
    $("scoreNum").textContent = a.score;
    $("scoreWidget").className = `score-widget ${a.verdict_tone}`;

    // KPI şeridi
    const kpis = [
      { label: "RSI (14)", val: m.rsi14 != null ? m.rsi14.toFixed(1) : "—", cls: m.rsi14 >= 70 ? "chg-down" : m.rsi14 <= 30 ? "chg-up" : "" },
      { label: "SMA 20", val: fmtPrice(m.sma20, unit), cls: "" },
      { label: "SMA 50", val: fmtPrice(m.sma50, unit), cls: "" },
      { label: "En Yakın Destek", val: fmtPrice(m.nearest_support, unit), cls: "chg-up" },
      { label: "En Yakın Direnç", val: fmtPrice(m.nearest_resistance, unit), cls: "chg-down" },
      { label: "Yıllık Oynaklık", val: m.annual_volatility != null ? `%${m.annual_volatility.toFixed(1).replace(".", ",")}` : "—", cls: "" },
    ];
    $("kpiStrip").innerHTML = kpis
      .map(
        (k) => `
        <div class="kpi-box">
          <div class="kpi-label">${escapeHtml(k.label)}</div>
          <div class="kpi-val tabular ${k.cls}">${k.val}</div>
        </div>`
      )
      .join("");

    // Faktör dağılımı
    const fl = $("factorsList");
    fl.innerHTML = (a.factors || []).length
      ? a.factors
          .map((f) => {
            const cls = f.delta > 0 ? "pos" : f.delta < 0 ? "neg" : "zero";
            const dStr = f.delta > 0 ? `+${f.delta}` : String(f.delta);
            return `
              <div class="factor-row">
                <span class="factor-delta ${cls} tabular">${dStr}</span>
                <span><strong>${escapeHtml(f.label)}:</strong> <span class="muted">${escapeHtml(f.note)}</span></span>
              </div>`;
          })
          .join("")
      : `<div class="muted small">Göstergeler nötr bölgede dengelendi.</div>`;

    // 4 Sütun
    $("pillarsGrid").innerHTML = (a.pillars || [])
      .map(
        (p) => `
        <div class="pillar-card">
          <div class="pillar-head">
            <h4>${escapeHtml(p.title)}</h4>
            <span class="badge ${p.tone}">${escapeHtml(p.badge)}</span>
          </div>
          <p class="pillar-now">${escapeHtml(p.now)}</p>
          <p class="pillar-edu"><strong>Nasıl Okumalı?</strong> ${escapeHtml(p.edu)}</p>
          <button class="term-link" data-term="${escapeHtml(p.term)}">Sözlükte incele: ${escapeHtml(p.term)} →</button>
        </div>`
      )
      .join("");

    $("pillarsGrid").querySelectorAll(".term-link").forEach((btn) => {
      btn.addEventListener("click", () => openTermModal(btn.dataset.term));
    });

    // Mum formasyonları
    const pGrid = $("patternsGrid");
    if (a.patterns && a.patterns.length) {
      $("patternsBox").classList.remove("hidden");
      pGrid.innerHTML = a.patterns
        .map(
          (p) => `
          <div class="pattern-item">
            <div class="pat-badge ${p.bias}">${escapeHtml(p.short)}</div>
            <div>
              <h4>${escapeHtml(p.name)}</h4>
              <div class="tiny muted">${escapeHtml(p.date)} • Güvenilirlik: ${escapeHtml(p.reliability)}</div>
              <p>${escapeHtml(p.desc)}</p>
            </div>
          </div>`
        )
        .join("");
    } else {
      $("patternsBox").classList.remove("hidden");
      pGrid.innerHTML = `<div class="muted small">Son mumlarda belirgin bir klasik mum formasyonu tespit edilmedi; bu durum piyasanın olağan seyrinde olduğunu gösterir.</div>`;
    }

    // Öğrenme ipuçları
    $("tipsList").innerHTML = (a.tips || []).map((t) => `<li>${escapeHtml(t)}</li>`).join("");
  }

  function redrawCharts() {
    if (!state.chartPayload) return;
    const mainCv = $("mainChart");
    const oscCv = $("oscChart");
    state.chartLayout = drawMainChart(mainCv, state.chartPayload, state.overlays, state.hoverIdx);
    drawOscillatorChart(oscCv, state.chartPayload, state.oscMode, state.hoverIdx);
    $("oscHint").textContent =
      state.oscMode === "rsi"
        ? "70 üstü: aşırı alım • 30 altı: aşırı satım • 50: denge çizgisi"
        : "Mavi: MACD çizgisi • Turuncu: Sinyal çizgisi • Yeşil/Kırmızı barlar: momentum farkı";
  }

  function handleChartHover(ev) {
    if (!state.chartPayload || !state.chartLayout) return;
    const cv = $("mainChart");
    const rect = cv.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const { padLeft, plotW, stepX, n } = state.chartLayout;
    const tooltip = $("chartTooltip");

    if (x < padLeft || x > padLeft + plotW) {
      state.hoverIdx = null;
      tooltip.classList.add("hidden");
      redrawCharts();
      return;
    }

    const idx = Math.max(0, Math.min(n - 1, Math.floor((x - padLeft) / stepX)));
    if (idx !== state.hoverIdx) {
      state.hoverIdx = idx;
      redrawCharts();
    }

    const c = state.chartPayload.candles[idx];
    const s = state.chartPayload.analysis.series;
    const unit = state.chartPayload.meta.unit;
    const dayPct = c.open ? ((c.close - c.open) / c.open) * 100 : 0;

    tooltip.innerHTML = `
      <div><strong>${escapeHtml(c.date)}</strong> (${fmtPct(dayPct)})</div>
      <div class="tabular">A: ${fmtPrice(c.open, unit)} • Y: ${fmtPrice(c.high, unit)}</div>
      <div class="tabular">D: ${fmtPrice(c.low, unit)} • K: <strong>${fmtPrice(c.close, unit)}</strong></div>
      ${c.volume > 0 ? `<div class="muted tabular">Hacim: ${c.volume.toLocaleString("tr-TR")}</div>` : ""}
      ${s.sma20[idx] != null ? `<div style="color:#38bdf8" class="tabular">SMA20: ${fmtPrice(s.sma20[idx], unit)}</div>` : ""}
      ${s.sma50[idx] != null ? `<div style="color:#f59e0b" class="tabular">SMA50: ${fmtPrice(s.sma50[idx], unit)}</div>` : ""}
      ${s.rsi14[idx] != null ? `<div style="color:#c4b5fd" class="tabular">RSI14: ${s.rsi14[idx].toFixed(1)}</div>` : ""}
    `;
    tooltip.classList.remove("hidden");
    // İmlecin sağında/solunda konumu ayarla
    const tipLeft = x > rect.width * 0.55 ? 14 : Math.min(rect.width - 235, x + 16);
    tooltip.style.left = `${Math.max(10, tipLeft)}px`;
  }

  /* ============ ACADEMY ============ */
  function updateCandleLab() {
    let o = parseInt($("icOpen").value, 10);
    let h = parseInt($("icHigh").value, 10);
    let l = parseInt($("icLow").value, 10);
    let c = parseInt($("icClose").value, 10);
    // Mantıksal sınırları koru: High >= max(O,C), Low <= min(O,C)
    const bodyMax = Math.max(o, c);
    const bodyMin = Math.min(o, c);
    if (h < bodyMax) { h = bodyMax; $("icHigh").value = h; }
    if (l > bodyMin) { l = bodyMin; $("icLow").value = l; }

    $("icOpenVal").textContent = o;
    $("icHighVal").textContent = h;
    $("icLowVal").textContent = l;
    $("icCloseVal").textContent = c;

    drawCandleLab($("candleLabCanvas"), o, h, l, c);

    const body = Math.abs(c - o);
    const rng = Math.max(h - l, 1);
    const upper = h - bodyMax;
    const lower = bodyMin - l;
    const bodyRatio = body / rng;
    let title = "";
    let desc = "";
    let psychology = "";

    if (bodyRatio <= 0.12) {
      title = "Doji (Kararsızlık Mumu)";
      desc = "Açılış ve kapanış neredeyse aynı seviyede.";
      psychology = "Alıcılar ve satıcılar tüm gün mücadele etti ama gün sonunda kimse üstünlük kuramadı. Mevcut trendin yorulduğunu düşündürebilir.";
    } else if (lower >= body * 2 && upper <= body * 0.6) {
      title = "Çekiç / Uzun Alt Fitil";
      desc = "Gövde yukarıda, alt fitil gövdenin en az 2 katı.";
      psychology = "Satıcılar fiyatı gün içinde ciddi biçimde aşağı çekti, ancak alıcılar düşük seviyelerden güçlü tepki verip fiyatı geri yukarı taşıdı.";
    } else if (upper >= body * 2 && lower <= body * 0.6) {
      title = "Kayan Yıldız / Uzun Üst Fitil";
      desc = "Gövde aşağıda, üst fitil oldukça uzun.";
      psychology = "Fiyat yukarı denendi ama o seviyede güçlü satıcılar belirdi ve kapanış aşağıda kaldı. Yükselişlerde direnç uyarısı verebilir.";
    } else if (c > o && bodyRatio >= 0.72) {
      title = "Güçlü Yeşil (Boğa) Mum";
      desc = "Büyük yeşil gövde, kısa fitiller.";
      psychology = "Gün boyu alıcılar kontrolü elinde tuttu. Eğer yüksek hacimle oluştuysa güçlü bir alım iştahını gösterir.";
    } else if (c < o && bodyRatio >= 0.72) {
      title = "Güçlü Kırmızı (Ayı) Mum";
      desc = "Büyük kırmızı gövde, kısa fitiller.";
      psychology = "Satıcılar seansın büyük kısmına hakim oldu; kapanış günün en düşüğüne yakın geldi.";
    } else if (c > o) {
      title = "Ilımlı Yükseliş Mumu";
      desc = "Kapanış açılışın üzerinde, dengeli fitiller var.";
      psychology = "Alıcılar hafif üstünlük sağladı ancak gün içi dalgalanma da hissedildi.";
    } else {
      title = "Ilımlı Düşüş Mumu";
      desc = "Kapanış açılışın altında, dengeli fitiller var.";
      psychology = "Satıcılar bir adım öndeydi; belirgin bir panik ya da dönüş şekli henüz oluşmadı.";
    }

    $("icExplain").innerHTML = `
      <h4>${title}</h4>
      <p><strong>Şekil:</strong> ${desc} (Gövde oranı: %${Math.round(bodyRatio * 100)})</p>
      <p><strong>Piyasa Psikolojisi:</strong> ${psychology}</p>
    `;
  }

  function renderAcademy() {
    const doneSet = new Set(state.completedLessons);
    const total = ACADEMY.lessons.length;
    $("academyProgressText").textContent = `${doneSet.size} / ${total}`;
    $("academyProgressFill").style.width = `${(doneSet.size / total) * 100}%`;

    const nav = $("lessonNav");
    nav.innerHTML = ACADEMY.lessons
      .map(
        (l) => `
        <button class="lesson-nav-btn ${l.id === state.activeLessonId ? "active" : ""}" data-lid="${l.id}">
          <div>
            <span class="lesson-num">${l.num}</span>
            <span class="lesson-nav-title">${escapeHtml(l.title)}</span>
          </div>
          <span class="done-mark ${doneSet.has(l.id) ? "checked" : ""}">✓</span>
        </button>`
      )
      .join("");

    nav.querySelectorAll(".lesson-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeLessonId = btn.dataset.lid;
        renderAcademy();
      });
    });

    const cur = ACADEMY.lessons.find((l) => l.id === state.activeLessonId) || ACADEMY.lessons[0];
    const isDone = doneSet.has(cur.id);
    $("lessonContent").innerHTML = `
      <span class="eyebrow">${cur.num}</span>
      <h2>${escapeHtml(cur.title)}</h2>
      ${cur.content}
      <div class="lesson-actions">
        <button class="btn-primary" id="markLessonBtn">${isDone ? "✓ Tamamlandı (Geri Al)" : "Dersi Tamamlandı Olarak İşaretle"}</button>
        <button class="btn-secondary" id="tryOnChartBtn">Bunu Grafikte Gör (${escapeHtml(cur.symbol)}) →</button>
      </div>
    `;

    $("markLessonBtn").addEventListener("click", () => {
      if (state.completedLessons.includes(cur.id)) {
        state.completedLessons = state.completedLessons.filter((id) => id !== cur.id);
      } else {
        state.completedLessons.push(cur.id);
      }
      saveJSON("ba_lessons_done", state.completedLessons);
      renderAcademy();
    });

    $("tryOnChartBtn").addEventListener("click", () => {
      switchTab("markets");
      loadChart(cur.symbol, "3mo", false, true);
    });
  }

  /* ============ QUIZ ============ */
  function renderQuiz() {
    const qs = ACADEMY.quiz;
    $("quizTotalText").textContent = qs.length;
    $("quizScoreText").textContent = state.quizScore;
    const card = $("quizCard");

    if (state.quizIndex >= qs.length) {
      const pct = Math.round((state.quizScore / qs.length) * 100);
      const msg =
        pct >= 80
          ? "Harika! Temel borsa ve grafik okuma mantığını oldukça iyi kavramışsın."
          : pct >= 50
          ? "Güzel ilerleme! Yanlış yaptığın konulara Rehber sekmesinden tekrar göz atabilirsin."
          : "Başlangıç için çok iyi bir alıştırma oldu. Dersleri okuyup tekrar denediğinde skorun hızla yükselecektir.";
      card.innerHTML = `
        <div class="quiz-progress">TEST TAMAMLANDI</div>
        <h2 class="quiz-question">Skorun: ${state.quizScore} / ${qs.length} (%${pct})</h2>
        <p class="muted">${msg}</p>
        <div class="quiz-footer">
          <button class="btn-primary" id="restartQuizBtn">Testi Yeniden Başlat</button>
        </div>
      `;
      $("restartQuizBtn").addEventListener("click", () => {
        state.quizIndex = 0;
        state.quizScore = 0;
        state.quizAnswered = false;
        renderQuiz();
      });
      return;
    }

    const q = qs[state.quizIndex];
    card.innerHTML = `
      <div class="quiz-progress">SORU ${state.quizIndex + 1} / ${qs.length}</div>
      <h2 class="quiz-question">${escapeHtml(q.q)}</h2>
      ${q.visual ? `<div class="quiz-visual"><canvas id="quizVisualCanvas" width="430" height="145"></canvas></div>` : ""}
      <div class="quiz-options">
        ${q.options
          .map((opt, idx) => `<button class="quiz-opt" data-idx="${idx}">${escapeHtml(opt)}</button>`)
          .join("")}
      </div>
      <div id="quizExplainSlot"></div>
      <div class="quiz-footer">
        <button class="btn-primary hidden" id="nextQuizBtn">${state.quizIndex === qs.length - 1 ? "Sonucu Gör" : "Sonraki Soru →"}</button>
      </div>
    `;

    if (q.visual) {
      drawQuizChart($("quizVisualCanvas"), q.visual);
    }

    card.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const chosen = parseInt(btn.dataset.idx, 10);
        const correct = q.answer;
        if (chosen === correct) state.quizScore++;
        $("quizScoreText").textContent = state.quizScore;

        card.querySelectorAll(".quiz-opt").forEach((b, i) => {
          b.disabled = true;
          if (i === correct) b.classList.add("correct");
          else if (i === chosen) b.classList.add("wrong");
        });

        $("quizExplainSlot").innerHTML = `
          <div class="quiz-explain">
            <strong>${chosen === correct ? "Doğru!" : "Yanlış — Doğru cevap işaretlendi."}</strong><br/>
            ${escapeHtml(q.explain)}
          </div>
        `;
        $("nextQuizBtn").classList.remove("hidden");
      });
    });

    $("nextQuizBtn").addEventListener("click", () => {
      state.quizIndex++;
      state.quizAnswered = false;
      renderQuiz();
    });
  }

  function generateLivePractice() {
    const box = $("liveQuizResult");
    if (!state.chartPayload) {
      box.classList.remove("hidden");
      box.innerHTML = "Önce Piyasalar sekmesinden bir sembolün yüklenmesini bekleyin.";
      return;
    }
    const p = state.chartPayload;
    const m = p.analysis.metrics;
    const unit = p.meta.unit;
    const rsi = m.rsi14;
    let question = "";
    let answer = "";
    if (rsi != null && rsi >= 70) {
      question = `${p.meta.name} için şu an RSI <strong>${rsi.toFixed(1)}</strong> seviyesinde. Bu durumda hangi risk öne çıkar?`;
      answer = "Aşırı alım bölgesindeyiz; güçlü trend devam etse bile kısa vadeli kâr satışı / düzeltme riskine karşı dikkatli olunmalı.";
    } else if (rsi != null && rsi <= 30) {
      question = `${p.meta.name} için RSI <strong>${rsi.toFixed(1)}</strong>. Deneyimli bir yatırımcı bu veriye nasıl yaklaşır?`;
      answer = "Aşırı satım tepki ihtimali yaratır ancak tek başına 'al' sinyali değildir; destek seviyesi ve hacim teyidi aranır.";
    } else if (m.sma20 != null && m.sma50 != null) {
      const above = p.price > m.sma20 && p.price > m.sma50;
      question = `${p.meta.name} fiyatı ${fmtPrice(p.price, unit)}, SMA20 ${fmtPrice(m.sma20, unit)}, SMA50 ${fmtPrice(m.sma50, unit)}. Kısa-orta vadeli trendi nasıl okursun?`;
      answer = above
        ? "Fiyat her iki ortalamanın da üzerinde; alıcıların kontrolü elinde tuttuğu pozitif trend yapısı görülüyor."
        : "Fiyat ortalamaların altında veya arasında; trendin güçlenmesi için ortalamaların üzerinde kalıcı kapanışlar takip edilir.";
    } else {
      question = `${p.meta.name} için teknik puan <strong>${p.analysis.score}/100</strong>. Bu puanı nasıl okumalısın?`;
      answer = `Bu puan trend, RSI, MACD, hacim ve Bollinger'ın birleşimidir. Asla tek başına al-sat emri değil, eğitim amaçlı özet bir fotoğraftır.`;
    }

    box.classList.remove("hidden");
    box.innerHTML = `
      <div style="margin-bottom:8px">${question}</div>
      <button class="btn-secondary full-width" id="revealLiveAns">Cevabı ve Yorumu Göster</button>
      <div id="liveAnsText" class="hidden" style="margin-top:9px; color:#bae6fd; line-height:1.45">${escapeHtml(answer)}</div>
    `;
    $("revealLiveAns").addEventListener("click", () => {
      $("liveAnsText").classList.remove("hidden");
      $("revealLiveAns").classList.add("hidden");
    });
  }

  /* ============ GLOSSARY & MODAL ============ */
  function renderGlossary() {
    const cats = ["Tümü", ...new Set(ACADEMY.glossary.map((g) => g.cat))];
    const bar = $("glossaryFilters");
    bar.innerHTML = cats
      .map(
        (c) => `<button class="filter-btn ${state.glossaryCat === c ? "active" : ""}" data-gcat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
      )
      .join("");
    bar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.glossaryCat = btn.dataset.gcat;
        renderGlossary();
      });
    });

    const q = state.glossaryQuery.trim().toLowerCase();
    const list = ACADEMY.glossary.filter((g) => {
      const catOk = state.glossaryCat === "Tümü" || g.cat === state.glossaryCat;
      const qOk = !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q);
      return catOk && qOk;
    });

    $("glossaryGrid").innerHTML = list.length
      ? list
          .map(
            (g) => `
          <div class="glossary-card">
            <span class="eyebrow">${escapeHtml(g.cat)}</span>
            <h3>${escapeHtml(g.term)}</h3>
            <p>${escapeHtml(g.def)}</p>
            <div class="glossary-ex"><strong>Örnek:</strong> ${escapeHtml(g.ex)}</div>
          </div>`
          )
          .join("")
      : `<div class="card muted">Aramanızla eşleşen terim bulunamadı.</div>`;
  }

  function openTermModal(termName) {
    const entry =
      ACADEMY.glossary.find((g) => g.term.toLowerCase() === termName.toLowerCase()) ||
      ACADEMY.glossary.find((g) => g.term.toLowerCase().includes(termName.toLowerCase()));
    if (!entry) return;
    $("modalTitle").textContent = entry.term;
    $("modalCat").textContent = entry.cat;
    $("modalBody").textContent = entry.def;
    $("modalExample").innerHTML = `<strong>Örnek:</strong> ${escapeHtml(entry.ex)}`;
    $("termModal").classList.remove("hidden");
  }

  function closeModal() {
    $("termModal").classList.add("hidden");
  }

  /* ============ EVENTS & INIT ============ */
  function bindEvents() {
    document.querySelectorAll(".nav-tab").forEach((b) => {
      b.addEventListener("click", () => switchTab(b.dataset.tab));
    });
    $("brandHome").addEventListener("click", () => switchTab("markets"));
    $("gotoAcademyBtn").addEventListener("click", () => switchTab("academy"));

    $("gotoBalanceBtn").addEventListener("click", () => {
      window.BorsaTemel.sirket(state.chartPayload.meta.symbol);
      switchTab("balance");
      window.scrollTo(0, 0);
    });

    $("refreshBtn").addEventListener("click", () => {
      window.BorsaTemel.yenile(state.tab);
      loadOverview(true);
      loadChart(state.selectedSymbol, state.range, true, false);
    });

    $("searchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = $("symbolInput").value.trim().toUpperCase();
      if (!val) return;
      switchTab("markets");
      loadChart(val, state.range, false, true);
      $("symbolInput").value = "";
    });

    $("toggleWatchBtn").addEventListener("click", () => {
      const sym = state.selectedSymbol;
      if (state.favorites.includes(sym)) {
        state.favorites = state.favorites.filter((s) => s !== sym);
      } else {
        state.favorites.unshift(sym);
      }
      saveJSON("ba_favorites", state.favorites);
      if (state.chartPayload) renderChartHeader(state.chartPayload);
      renderWatchlist();
    });

    document.querySelectorAll("#rangeButtons .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => loadChart(state.selectedSymbol, btn.dataset.range, false, false));
    });

    document.querySelectorAll("#overlayToggles input[type='checkbox']").forEach((cb) => {
      cb.addEventListener("change", () => {
        state.overlays[cb.dataset.overlay] = cb.checked;
        cb.closest(".chip-toggle").classList.toggle("active", cb.checked);
        redrawCharts();
      });
    });

    document.querySelectorAll("[data-osc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.oscMode = btn.dataset.osc;
        document.querySelectorAll("[data-osc]").forEach((b) => b.classList.toggle("active", b === btn));
        redrawCharts();
      });
    });

    const mainCv = $("mainChart");
    mainCv.addEventListener("mousemove", handleChartHover);
    mainCv.addEventListener("mouseleave", () => {
      state.hoverIdx = null;
      $("chartTooltip").classList.add("hidden");
      redrawCharts();
    });

    // Mum Laboratuvarı
    ["icOpen", "icHigh", "icLow", "icClose"].forEach((id) => {
      $(id).addEventListener("input", updateCandleLab);
    });
    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const presets = {
          bull: [85, 130, 82, 126],
          hammer: [112, 118, 62, 117],
          shooting: [88, 142, 84, 86],
          doji: [104, 132, 76, 105],
        };
        const p = presets[btn.dataset.preset];
        if (!p) return;
        $("icOpen").value = p[0];
        $("icHigh").value = p[1];
        $("icLow").value = p[2];
        $("icClose").value = p[3];
        updateCandleLab();
      });
    });

    // Quiz
    $("generateLiveQuestionBtn").addEventListener("click", generateLivePractice);

    // Glossary
    $("glossarySearch").addEventListener("input", (e) => {
      state.glossaryQuery = e.target.value;
      renderGlossary();
    });

    // Modal
    $("closeModalBtn").addEventListener("click", closeModal);
    $("modalBackdrop").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });

    window.addEventListener("resize", () => {
      if (state.tab === "markets") redrawCharts();
    });
  }

  // Başlat
  bindEvents();
  renderAcademy();
  renderQuiz();
  renderGlossary();
  updateCandleLab();
  loadOverview(false);
  loadChart(state.selectedSymbol, state.range, false, false);
})();
