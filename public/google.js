/* Google Maps oficial por baixo do Leaflet, que continua cuidando dos toques e das moedas.
   Sem chave, sem internet ou com a chave recusada, fica o mapa próprio do site. */
window.fundoGoogle = async (map, avisa) => {
  const raiz = document.documentElement, sat = document.getElementById("sat");
  const desliga = t => { caiu = true; raiz.classList.remove("g"); sat.hidden = true; map.off("move zoom zoomend moveend resize", segue); if (t) avisa(t); };
  let g = null, caiu = false;
  function segue() { const c = map.getCenter(); g?.moveCamera({ center: { lat: c.lat, lng: c.lng }, zoom: map.getZoom() }); }
  try {
    const { google: key } = await (await fetch("/api/config")).json();
    if (!key) return;
    window.gm_authFailure = () => desliga("O Google recusou a chave do mapa. Confira a restrição de site e o faturamento.");
    await new Promise((ok, erro) => {
      window.googlePronto = ok;
      const s = document.createElement("script");
      s.src = "https://maps.googleapis.com/maps/api/js?" + new URLSearchParams({ key, v: "quarterly", language: "pt-BR", region: "BR", loading: "async", callback: "googlePronto" });
      s.async = true; s.onerror = erro; document.head.append(s);
    });
    const { Map } = await google.maps.importLibrary("maps"), c = map.getCenter();
    g = new Map(document.getElementById("gm"), { center: { lat: c.lat, lng: c.lng }, zoom: map.getZoom(), mapTypeId: "roadmap", colorScheme: "DARK", disableDefaultUI: true, gestureHandling: "none", keyboardShortcuts: false, clickableIcons: false, isFractionalZoomEnabled: true, backgroundColor: "#141414" });
    map.on("move zoom zoomend moveend resize", segue); segue();
    google.maps.event.addListenerOnce(g, "tilesloaded", () => { if (!caiu) { raiz.classList.add("g"); sat.hidden = false; } });
    sat.onclick = () => { const s = g.getMapTypeId() !== "hybrid"; g.setMapTypeId(s ? "hybrid" : "roadmap"); sat.textContent = s ? "Mapa" : "Satélite"; sat.setAttribute("aria-pressed", s); };
  } catch { desliga(); }
};
