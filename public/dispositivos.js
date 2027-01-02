/* Dispositivos do dono: cada aparelho tem nome, tipo e posição própria.
   O navegador guarda qual dispositivo ele é; só ele envia o GPS desse dispositivo. */
window.dispositivos = ({ map, $, esc, ago, toast, fail, write, show, moeda, vai, marca, mudou }) => {
  const svg = d => `<svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const TIPOS = {
    celular: ["Celular", svg('<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>'), "Abra o mapa no celular e toque em Usar este aparelho."],
    rayban: ["Ray-Ban Meta", svg('<circle cx="6.500" cy="13.500" r="4"/><circle cx="17.500" cy="13.500" r="4"/><path d="M10.500 12.500q1.500-1 3 0M2.500 12.500 4 7M21.500 12.500 20 7"/>'), "O óculos não abre o mapa: a posição vem do celular que anda com ele. Abra o mapa no celular e toque em Usar este aparelho."],
    quest: ["Meta Quest 3", svg('<path d="M4 8h16a2 2 0 0 1 2 2v5a3 3 0 0 1-3 3h-3l-2.500-2.500h-3L8 18H5a3 3 0 0 1-3-3v-5a2 2 0 0 1 2-2zM7 11v3M12 11v1.500M17 11v3"/>'), "Abra o mapa no navegador do Quest e toque em Usar este aparelho. Ele não tem GPS e usa o Wi-Fi, então a posição é aproximada. Se não funcionar, marque no mapa."],
    outro: ["Outro", svg('<path d="M12 21.500s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9.500" r="2.500"/>'), "Abra o mapa no navegador do aparelho e toque em Usar este aparelho."],
  };
  const K = "dmovies-dispositivo", VELHO = 6e5, tipo = d => TIPOS[d.tipo] || TIPOS.outro, marks = {};
  let db = null, lista = [], este = null, chave = "", w = null, env = null, ult = 0, trava = null, sel = null, cur = null, marcando = null, prazo;
  try { [este, chave] = (localStorage.getItem(K) || "").split(":"); este ||= null; } catch {}
  const lembra = id => { este = id; chave = id ? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("") : ""; try { id ? localStorage.setItem(K, id + ":" + chave) : localStorage.removeItem(K); } catch {} };
  const tem = d => Number.isFinite(d?.pos?.lat) && Number.isFinite(d?.pos?.lng), acha = id => lista.find(d => d.id === id);
  const quando = d => !tem(d) ? "Sem posição" : "Atualizado " + ago(d.pos.at) + (d.pos.prec > 50 ? `, precisão de ${Math.round(d.pos.prec)} m` : "");
  const pos = id => db.doc("dispositivos/" + id + "/pos");

  /* envio do GPS deste aparelho */
  const acorda = async () => { try { if (w !== null && !document.hidden && !trava) { trava = await navigator.wakeLock.request("screen"); trava.addEventListener("release", () => trava = null); if (w === null) trava?.release(); } } catch {} };
  function para() { if (w !== null) navigator.geolocation.clearWatch(w); w = null; env = null; ult = 0; clearTimeout(prazo); trava?.release().catch(() => {}); }
  function chegou(id, { coords: c }) {
    if (este !== id || (env && c.accuracy > 80 && Date.now() - env.at < 20000)) return;
    clearTimeout(prazo);
    const p = { lat: +c.latitude.toFixed(6), lng: +c.longitude.toFixed(6), prec: Math.round(c.accuracy), at: Date.now() };
    const d = env ? map.distance([env.lat, env.lng], [p.lat, p.lng]) : 1e9;
    if (p.at - ult < 5000 || (d < 3 && p.at - ult < 30000)) return;
    ult = p.at; env = p;
    const de = chave;
    write("d" + id, () => este === id && chave === de ? pos(id).set({ ...p, de }) : null).catch(x => { if (x?.code === "parado" && chave === de) { para(); lembra(null); mudou(); toast("Este aparelho parou de enviar a posição"); } });
  }
  function liga(avisa) {
    const id = este; if (!id || w !== null) return;
    const sem = () => toast("Este aparelho não informou a localização. Toque em Marcar no mapa.");
    if (!navigator.geolocation) return avisa && sem();
    w = navigator.geolocation.watchPosition(g => chegou(id, g), e => { if (e.code === 1) { para(); lembra(null); mudou(); toast("A localização está bloqueada. Libere no navegador ou toque em Marcar no mapa."); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    if (avisa) prazo = setTimeout(sem, 15000);
    acorda();
  }
  const solta = async id => { if (este === id) { para(); lembra(null); } await write("d" + id, () => pos(id).delete()); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && w !== null) { navigator.geolocation.clearWatch(w); w = null; liga(); } });

  /* telas */
  const bola = d => `<span class="lg disp">${tipo(d)[1]}</span>`;
  function pinta(view) {
    const vis = lista.filter(tem), ids = new Set(vis.map(d => d.id));
    for (const i in marks) if (!ids.has(i)) { marks[i].remove(); delete marks[i]; }
    for (const d of vis) {
      let m = marks[d.id]; const k = d.nome + "|" + d.tipo;
      if (m?.k !== k) {
        m?.remove(); const f = t => `<span class="fc" style="transform:${t}">${tipo(d)[1]}</span>`;
        m = marks[d.id] = L.marker([d.pos.lat, d.pos.lng], { title: d.nome, zIndexOffset: 1500, icon: L.divIcon({ className: "eu disp", iconSize: [46, 46], iconAnchor: [23, 32], html: moeda(f, f) }) }).addTo(map).on("click", () => abre(d.id)); m.k = k;
      }
      m.setLatLng([d.pos.lat, d.pos.lng]); m.getElement().classList.toggle("oculto", Date.now() - d.pos.at > VELHO);
    }
    $("dbt").hidden = !db;
    if (view === "disp") $("dl").innerHTML = lista.filter(d => d.meu).map(d => `<div class="day"><div class="row" style="border:0;padding:0">${bola(d)}<div><button class="nome" data-dv="${esc(d.id)}">${esc(d.nome)}</button><div class="st${tem(d) && Date.now() - d.pos.at < VELHO ? " aberto" : ""}">${esc(quando(d))}${este === d.id ? " · este aparelho" : ""}</div></div><button class="sec" data-de="${esc(d.id)}">Alterar</button></div>
      <div class="dbs">${este === d.id ? "" : `<button class="sec" data-du="${esc(d.id)}">Usar este aparelho</button>`}<button class="sec" data-dm="${esc(d.id)}">Marcar no mapa</button>${tem(d) || este === d.id ? `<button class="sec" data-dp="${esc(d.id)}">Parar</button>` : ""}</div></div>`).join("") || '<p class="mut">Nenhum dispositivo deste aparelho ainda. Cadastre o celular, o Ray-Ban ou o Quest.</p>';
    if (view === "dv") {
      const d = acha(sel); if (!tem(d)) return show("");
      $("dvt").textContent = d.nome;
      $("dvb").innerHTML = `<p class="mut" style="margin:0">${esc(quando(d))}</p><a class="go pri" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${+d.pos.lat},${+d.pos.lng}">Como chegar</a>`;
    }
  }
  function abre(id) { const d = acha(id); if (!tem(d)) return toast("Este dispositivo ainda não tem posição."); sel = id; show("dv"); vai(d.pos.lat, d.pos.lng); }
  const dica = () => $("dh").textContent = TIPOS[$("dtipo").value][2];
  function form(d) { cur = d?.id ?? null; $("dft").textContent = d ? "Alterar dispositivo" : "Novo dispositivo"; $("dnome").value = d?.nome ?? ""; $("dtipo").value = d && TIPOS[d.tipo] ? d.tipo : "celular"; $("ddel").hidden = !d; $("dfe").textContent = ""; dica(); show("dform"); }
  $("dtipo").innerHTML = Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${t[0]}</option>`).join("");
  $("dtipo").onchange = dica; $("dbt").onclick = () => show("disp"); $("dnovo").onclick = () => form();
  $("df").onsubmit = async e => {
    e.preventDefault(); const t = $("dtipo").value, nome = $("dnome").value.trim() || TIPOS[t][0];
    $("dsave").disabled = true; $("dfe").textContent = "";
    try { const r = cur ? db.doc("dispositivos/" + cur) : db.collection("dispositivos").doc(); await write("d" + r.id, () => r.set({ nome, tipo: t })); show("disp"); toast("Dispositivo salvo"); } catch (x) { $("dfe").textContent = x?.code === "cheio" ? "O limite de dispositivos acabou. Exclua um antigo." : fail(x); }
    $("dsave").disabled = false;
  };
  $("ddel").onclick = async () => {
    const id = cur; if (este === id) { para(); lembra(null); }
    try { await write("d" + id, () => db.doc("dispositivos/" + id).delete()); show("disp"); toast("Dispositivo excluído"); } catch (x) { $("dfe").textContent = fail(x); }
  };
  $("dl").onclick = async e => {
    const d = e.target.closest("button")?.dataset; if (!d) return;
    if (d.dv) abre(d.dv); else if (d.de) form(acha(d.de));
    else if (d.dm) { marcando = d.dm; marca(acha(d.dm)?.pos); }
    else if (d.dp) { try { await solta(d.dp); mudou(); toast("O dispositivo saiu do mapa"); } catch (x) { toast(fail(x)); } }
    else if (d.du) {
      const id = d.du, antes = este; para(); lembra(id); const de = chave;
      try {
        if (antes && antes !== id) await write("d" + antes, () => pos(antes).delete());
        await write("d" + id, () => pos(id).set({ de, inicia: true }));
        if (chave !== de) return;
        mudou(); toast("Este aparelho agora envia a posição. Deixe o mapa aberto."); liga(true);
      } catch (x) { if (chave === de) lembra(null); mudou(); toast(fail(x)); }
    }
  };
  return {
    pinta, posicoes: () => lista.filter(tem).map(d => d.pos),
    async marcou(p) { const id = marcando; if (este === id) { para(); lembra(null); } try { await write("d" + id, () => pos(id).set(p)); toast("Posição salva"); } catch (x) { toast(fail(x)); } },
    inicia(b) {
      db = b;
      db.collection("dispositivos").onSnapshot(s => {
        lista = s.docs.map(x => ({ ...x.data(), id: x.id })).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
        if (este) acha(este)?.meu ? liga() : (para(), lembra(null));
        mudou();
      }, () => {});
    },
  };
};
