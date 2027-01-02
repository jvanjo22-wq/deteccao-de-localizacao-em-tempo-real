/* Página da loja dentro do mapa: mensagem do dia, propagandas e stories de 24 horas */
window.lojaUI = ({ esc, toast, fail, show, acha, salva, lg }) => {
  const $ = i => document.getElementById(i), DIA = 864e5, MAX = 4e6, NA = 6, NS = 10;
  const mid = m => /^[a-z0-9]{12,40}$/.test(m || "") ? "/api/midia/" + m : "";
  const link = u => /^https?:\/\/[^\s]+$/i.test(u || "") ? u : "";
  const vivos = p => (p.stories || []).filter(s => mid(s.m) && s.at > Date.now() - DIA).sort((a, b) => a.at - b.at);
  const idade = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "agora" : m < 60 ? "há " + m + " min" : "há " + Math.floor(m / 60) + " h"; };
  const mini = s => s.v ? `<video src="${mid(s.m)}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${mid(s.m)}" alt="">`;

  /* o que o visitante vê */
  const pagina = p => {
    const st = vivos(p), ads = (p.ads || []).filter(a => a.t || mid(a.m));
    return (st.length ? `<div class="sts" aria-label="Stories">${st.map((s, i) => `<button data-st="${i}" aria-label="Ver story ${i + 1}"><span>${mini(s)}</span></button>`).join("")}</div>` : "")
      + (p.msg?.t ? `<section class="msgd"><small>Mensagem do dia</small><p>${esc(p.msg.t)}</p></section>` : "")
      + (p.perfil?.itens?.length ? `<ul class="itens">${p.perfil.itens.map(x => `<li><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l5 5 9-12"/></svg>${esc(x)}</li>`).join("")}</ul>` : "")
      + (ads.length ? `<div class="ads">${ads.map(a => { const u = link(a.u), d = (mid(a.m) ? `<img src="${mid(a.m)}" alt="">` : "") + (a.t || u ? `<div><b>${esc(a.t)}</b>${u ? "<span>Ver mais</span>" : ""}</div>` : "");
        return u ? `<a target="_blank" rel="noopener" href="${esc(u)}">${d}</a>` : `<article>${d}</article>`; }).join("")}</div>` : "");
  };

  /* topo no estilo do perfil da loja */
  const cor = p => /^#[0-9a-f]{6}$/i.test(p.perfil?.cor || "") ? p.perfil.cor : "";
  const tema = p => { const c = cor(p), i = $("info"); i.classList.toggle("cor", !!c); if (!c) return; const [r, g, b] = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); i.style.setProperty("--loja", c); i.style.setProperty("--sobre", r * .3 + g * .59 + b * .11 > 130 ? "#141414" : "#fff"); };
  const topo = (p, e) => { const f = p.perfil || {}, ig = /^[\w.]+$/.test(f.ig || "") ? f.ig : "", z = /^\d{10,15}$/.test(f.wpp || "") ? f.wpp : "";
    return `<div class="hero">${lg(p, "")}<strong>${esc(p.nome)}</strong>${f.frase || p.tipo ? `<em>${esc(f.frase || p.tipo)}</em>` : ""}<div class="st ${e.c}">${esc(e.t)}</div>${ig ? `<a class="ig" target="_blank" rel="noopener" href="https://www.instagram.com/${ig}/">${f.seg ? `<span><b>${esc(f.seg)}</b> seguidores</span>` : ""}<u>@${ig}</u></a>` : ""}</div>`
      + (z ? `<a class="go pri" style="margin-top:0" target="_blank" rel="noopener" href="https://wa.me/${z}">Chamar no WhatsApp</a>` : ""); };

  /* stories em tela cheia */
  let L = [], n = 0, tempo;
  const fecha = () => { clearTimeout(tempo); $("sv").hidden = true; $("sm").replaceChildren(); };
  const mostra = i => {
    clearTimeout(tempo); if (i < 0) i = 0; if (i >= L.length) return fecha(); n = i; const s = L[i];
    $("sb").innerHTML = L.map((_, k) => `<i class="${k < i ? "ok" : k === i ? "ja" : ""}"></i>`).join(""); $("sh").textContent = idade(s.at);
    const e = document.createElement(s.v ? "video" : "img"); e.src = mid(s.m); $("sm").replaceChildren(e);
    if (s.v) { e.playsInline = true; e.onended = () => mostra(i + 1); e.onloadedmetadata = () => $("sb").style.setProperty("--d", (e.duration || 5) + "s"); e.play().catch(() => { e.muted = true; e.play().catch(() => {}); }); }
    else { $("sb").style.setProperty("--d", "5s"); tempo = setTimeout(() => mostra(i + 1), 5000); }
  };
  $("sx").onclick = fecha; $("sa").onclick = () => mostra(n - 1); $("sp").onclick = () => mostra(n + 1);
  document.addEventListener("keydown", e => { if ($("sv").hidden) return; const k = { Escape: fecha, ArrowLeft: () => mostra(n - 1), ArrowRight: () => mostra(n + 1) }[e.key]; if (k) { e.stopImmediatePropagation(); k(); } }, true);
  $("ib").addEventListener("click", e => { const b = e.target.closest("[data-st]"), p = acha(); if (!b || !p) return; L = vivos(p); $("sn").innerHTML = lg(p, "") + `<b>${esc(p.nome)}</b>`; $("sv").hidden = false; mostra(+b.dataset.st); });

  /* edição, só para o dono */
  let pid = null, A = [], S = [], sobe = 0;
  const pinta = () => {
    $("pa").innerHTML = A.map((a, i) => `<div class="ed" data-i="${i}"><div class="ei"><label class="foto sec">${mid(a.m) ? `<img src="${mid(a.m)}" alt="">` : "Foto"}<input type="file" accept="image/*" data-f="ad" aria-label="Foto da propaganda ${i + 1}"></label><div><input data-c="t" maxlength="80" placeholder="Texto da propaganda" aria-label="Texto da propaganda ${i + 1}" value="${esc(a.t)}"><input data-c="u" maxlength="400" inputmode="url" placeholder="Link, se tiver" aria-label="Link da propaganda ${i + 1}" value="${esc(a.u)}"></div></div><button type="button" data-ra>Tirar</button></div>`).join("");
    $("pna").hidden = A.length >= NA;
    $("ps").innerHTML = S.map((s, i) => `<div>${mini(s)}<button type="button" data-rs="${i}" aria-label="Tirar story ${i + 1}">×</button><small>${idade(s.at)}</small></div>`).join("");
    $("pls").hidden = S.length >= NS;
  };
  const ocupado = d => { sobe += d; $("psv").disabled = sobe > 0; $("psv").textContent = sobe ? "Enviando a mídia" : "Salvar página"; };
  async function envia(f) {
    let b = f; const v = f.type.startsWith("video/");
    if (!v) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const e = Math.min(1, 1440 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth * e); c.height = Math.round(i.naturalHeight * e); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); b = await new Promise(r => c.toBlob(r, "image/jpeg", .84)); } catch { throw "Não consegui abrir essa imagem."; } finally { URL.revokeObjectURL(u); } }
    if (b.size > MAX) throw "O vídeo passa de 4 MB. Corte ou diminua a qualidade.";
    const r = await fetch("/api/midia", { method: "POST", headers: { "content-type": b.type }, body: b }).catch(() => null);
    if (!r?.ok) throw r?.status === 403 ? "Entre de novo com a senha." : r?.status === 415 ? "Use foto, ou vídeo MP4 ou MOV." : "O envio falhou. Tente de novo.";
    return { m: (await r.json()).id, v };
  }
  const abre = id => { const p = acha(id); if (!p) return; pid = p.id; $("pt").textContent = p.nome; $("pm").value = p.msg?.t || ""; A = (p.ads || []).map(a => ({ t: a.t || "", u: a.u || "", m: a.m || "" })); S = vivos(p).map(s => ({ ...s })); const f = p.perfil || {}; $("pfr").value = f.frase || ""; $("pig").value = f.ig ? "@" + f.ig : ""; $("psg").value = f.seg || ""; $("pwp").value = f.wpp || ""; $("pcor").value = cor(p) || "#e0261d"; $("pit").value = (f.itens || []).join("\n"); $("pe").textContent = ""; pinta(); show("pag"); $("pf").scrollTop = 0; };
  $("pf").addEventListener("input", e => { const c = e.target.dataset.c; if (c) A[e.target.closest(".ed").dataset.i][c] = e.target.value; });
  $("pf").addEventListener("change", async e => {
    const x = e.target; if (x.type !== "file") return; const fs = [...x.files], a = x.dataset.f === "ad" ? A[x.closest(".ed").dataset.i] : null, de = pid; x.value = ""; $("pe").textContent = "";
    ocupado(1);
    try { for (const f of a ? fs.slice(0, 1) : fs.slice(0, NS - S.length)) { const m = await envia(f); if (pid !== de) return; a ? a.m = m.m : S.push({ m: m.m, v: m.v, at: Date.now() }); pinta(); } }
    catch (t) { $("pe").textContent = typeof t === "string" ? t : "O envio falhou. Tente de novo."; }
    finally { ocupado(-1); }
  });
  $("pf").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("ra" in b.dataset) A.splice(b.closest(".ed").dataset.i, 1); else if (b.dataset.rs) S.splice(b.dataset.rs, 1); else return; pinta(); });
  $("pna").onclick = () => { A.push({ t: "", u: "", m: "" }); pinta(); $("pa").lastElementChild.querySelector("[data-c]").focus(); };
  $("pf").onsubmit = async e => {
    e.preventDefault(); if (sobe) return; const ads = [];
    for (const a of A) { let u = a.u.trim(); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; if (u && !/^https?:\/\/[^\s/.]+\.[^\s]+$/i.test(u)) return $("pe").textContent = "Confira o link: " + a.u; if (a.t.trim() || a.m) ads.push({ t: a.t.trim(), u, m: a.m }); else if (u) return $("pe").textContent = "Coloque uma foto ou um texto na propaganda com link."; }
    const ig = $("pig").value.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, ""); if (ig && !/^[\w.]{1,30}$/.test(ig)) return $("pe").textContent = "Confira o Instagram.";
    let wpp = $("pwp").value.replace(/\D/g, ""); if (wpp.length === 10 || wpp.length === 11) wpp = "55" + wpp; if (wpp && (wpp.length < 12 || wpp.length > 15)) return $("pe").textContent = "Confira o WhatsApp, com DDD.";
    const c = $("pcor").value, perfil = { frase: $("pfr").value.trim(), ig, seg: $("psg").value.trim(), wpp, cor: c === "#e0261d" ? "" : c, itens: $("pit").value.split("\n").map(x => x.trim()).filter(Boolean).slice(0, 6) };
    const p = acha(pid); if (!p) return show(""); const t = $("pm").value.trim(), { id, ...o } = p;
    $("psv").disabled = true;
    try { await salva(id, { ...o, perfil, msg: { t, at: t === p.msg?.t ? p.msg.at : Date.now() }, ads, stories: S }); show("info"); toast("Página da loja atualizada"); } catch (x) { $("pe").textContent = fail(x); }
    $("psv").disabled = false;
  };
  return { pagina, topo, tema, cor, abre };
};
