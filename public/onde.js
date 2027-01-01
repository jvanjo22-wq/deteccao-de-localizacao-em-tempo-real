/* "Onde estou": GPS de quem abriu a página, sem senha. A posição fica só no aparelho, nada é enviado. */
window.ondeEstou = (map, avisa) => {
  const b = document.getElementById("onde"), K = "dmovies-gps";
  let w = null, ponto = null, raio = null, segue = false, primeiro = true;
  const lembra = v => { try { v ? localStorage.setItem(K, "1") : localStorage.removeItem(K); } catch {} };
  const pinta = () => b.setAttribute("aria-pressed", segue);
  function chegou({ coords: c }) {
    const p = [c.latitude, c.longitude];
    if (!ponto) {
      raio = L.circle(p, { radius: c.accuracy, color: "#4da3ff", weight: 1, fillOpacity: .12, interactive: false }).addTo(map);
      ponto = L.marker(p, { interactive: false, zIndexOffset: 900, icon: L.divIcon({ className: "aqui", iconSize: [22, 22] }) }).addTo(map);
    }
    ponto.setLatLng(p); raio.setLatLng(p).setRadius(c.accuracy); lembra(true);
    if (segue) { map.setView(p, primeiro ? Math.max(map.getZoom(), 16) : map.getZoom(), { animate: false }); primeiro = false; }
  }
  function falhou(e) {
    if (e.code !== 1) { if (!ponto) avisa("Procurando o sinal do GPS."); return; }
    navigator.geolocation.clearWatch(w); w = null; segue = false; pinta(); lembra(false);
    avisa("A localização está bloqueada. Libere nos Ajustes do iPhone para o Safari e toque de novo.");
  }
  function liga() {
    if (!navigator.geolocation) return avisa("Este navegador não tem GPS.");
    segue = true; primeiro = true; pinta();
    if (ponto) { map.setView(ponto.getLatLng(), Math.max(map.getZoom(), 16), { animate: false }); primeiro = false; }
    if (w === null) w = navigator.geolocation.watchPosition(chegou, falhou, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  }
  b.onclick = liga;
  map.on("dragstart", () => { segue = false; pinta(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && w !== null) { navigator.geolocation.clearWatch(w); w = navigator.geolocation.watchPosition(chegou, falhou, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }); } });
  let antes = false; try { antes = localStorage.getItem(K) === "1"; } catch {}
  if (location.hash === "#gps" || antes) liga();
};
