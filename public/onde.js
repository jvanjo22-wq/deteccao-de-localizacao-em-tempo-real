/* No link /joao, e na página geral quando o dono entrou, o ponto azul vira a moeda 3D com a foto.
   "Onde estou": GPS de quem abriu a página, sem senha. A posição fica só no aparelho, nada é enviado. */
window.ondeEstou = (map, avisa, joao) => {
  const b = document.getElementById("onde"), K = "dmovies-gps";
  let tempo, w = null, ponto = null, raio = null, segue = false, primeiro = true;
  const lembra = v => { try { v ? localStorage.setItem(K, "1") : localStorage.removeItem(K); } catch {} };
  const pinta = () => b.setAttribute("aria-pressed", segue);
  const cria = p => { ponto = L.marker(p, { interactive: !!joao, zIndexOffset: 1000, title: joao ? "João" : "", icon: joao ? joao.icone() : L.divIcon({ className: "aqui", iconSize: [22, 22] }) }).addTo(map); if (joao) ponto.on("click", joao.toque); };
  function chegou({ coords: c }) {
    const p = [c.latitude, c.longitude];
    if (!ponto) {
      raio = L.circle(p, { radius: c.accuracy, color: "#4da3ff", weight: 1, fillOpacity: .12, interactive: false }).addTo(map);
      cria(p);
    }
    joao?.chegou(p);
    // passos curtos deslizam em 1 segundo; saltos grandes vão direto
    const perto = !primeiro && map.distance(ponto.getLatLng(), p) < 400, el = ponto.getElement();
    el.classList.toggle("anda", perto); clearTimeout(tempo); tempo = setTimeout(() => el.classList.remove("anda"), 1100);
    ponto.setLatLng(p); raio.setLatLng(p).setRadius(c.accuracy); lembra(true);
    if (segue) { if (perto) map.panTo(p, { animate: true, duration: 1, easeLinearity: 1, noMoveStart: true }); else map.setView(p, primeiro ? Math.max(map.getZoom(), 16) : map.getZoom(), { animate: false }); primeiro = false; }
  }
  function falhou(e) {
    if (e.code !== 1) { if (!ponto) avisa("Procurando o sinal do GPS."); return; }
    navigator.geolocation.clearWatch(w); w = null; if (segue && !ponto) joao?.falhou(); segue = false; pinta(); lembra(false);
    avisa("A localização está bloqueada. Libere nos Ajustes do iPhone para o Safari e toque de novo.");
  }
  function liga() {
    if (!navigator.geolocation) return avisa("Este navegador não tem GPS.");
    segue = true; primeiro = true; pinta();
    if (ponto) { map.setView(ponto.getLatLng(), Math.max(map.getZoom(), 16), { animate: false }); primeiro = false; }
    if (w === null) w = navigator.geolocation.watchPosition(chegou, falhou, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  }
  b.onclick = liga;
  map.on("zoomstart movestart", () => ponto?.getElement().classList.remove("anda"));
  map.on("dragstart", () => { segue = false; pinta(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && w !== null) { navigator.geolocation.clearWatch(w); w = navigator.geolocation.watchPosition(chegou, falhou, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }); } });
  let antes = false; try { antes = localStorage.getItem(K) === "1"; } catch {}
  if (joao || location.hash === "#gps" || antes) liga();
  return {
    solta: () => { segue = false; pinta(); },
    moeda: j => { if (joao) return; joao = j; if (ponto) { const p = ponto.getLatLng(); ponto.remove(); cria(p); j.chegou([p.lat, p.lng]); } if (!segue) liga(); }
  };
};
