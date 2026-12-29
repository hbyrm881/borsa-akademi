/* Yayın sürümü: programın /api/ isteklerini saatlik üretilen hazır dosyalardan karşılar. */
(function () {
  const agdan = window.fetch.bind(window);
  const bellek = new Map(); // aynı dosya 5 dakika içinde yeniden indirilmez
  const yanit = (veri, kod = 200) => new Response(JSON.stringify(veri), { status: kod, headers: { "Content-Type": "application/json" } });
  function oku(yol, yenile) {
    const k = bellek.get(yol);
    if (!yenile && k && Date.now() - k.an < 300000) return k.soz;
    const soz = agdan(`data/${yol}?t=${Math.floor(Date.now() / 60000)}`, { cache: "no-store" }).then((y) => {
      if (y.status === 404) return null;
      if (!y.ok) throw new TypeError("Veri dosyası alınamadı");
      return y.json();
    });
    bellek.set(yol, { an: Date.now(), soz });
    soz.catch(() => bellek.delete(yol));
    return soz;
  }
  window.fetch = async function (adres, secenek) {
    if (typeof adres !== "string" || !adres.startsWith("/api/")) return agdan(adres, secenek);
    const u = new URL(adres, "http://x"), p = u.searchParams, yenile = p.get("refresh") === "1";
    if (u.pathname === "/api/overview") return yanit(await oku("overview.json", yenile));
    const genel = await oku("overview.json");
    const istenen = (p.get("symbol") || "").trim().toUpperCase();
    const s = [istenen, istenen + ".IS"].find((x) => genel.symbols.some(([k]) => k === x));
    if (!s) return yanit({ error: `${istenen} yayın sürümünde yok. Arama kutusuna yazarken çıkan listeden seçebilirsin.` }, 404);
    const ad = s.replace(/[^A-Z0-9]/g, "_");
    if (u.pathname === "/api/fundamentals") {
      const b = await oku(`fundamentals/${ad}.json`);
      return b ? yanit(b) : yanit({ error: `Bu sembol için bilanço verisi yok: ${s}` }, 404);
    }
    const f = await oku(`price/${ad}.json`, yenile);
    if (!f) return yanit({ error: `Veri bulunamadı: ${s}` }, 404);
    return yanit(u.pathname === "/api/history" ? f.gecmis : f.grafik[p.get("range")] || f.grafik["3mo"]);
  };
  // Arama kutusunda yayındaki semboller önerilir
  document.addEventListener("DOMContentLoaded", async () => {
    try {
      const { symbols } = await oku("overview.json"), l = document.createElement("datalist");
      l.id = "sembolListesi";
      symbols.forEach(([k, a]) => { const o = document.createElement("option"); o.value = k; o.label = a; l.append(o); });
      document.body.append(l);
      document.getElementById("symbolInput").setAttribute("list", l.id);
    } catch {}
  });
})();
