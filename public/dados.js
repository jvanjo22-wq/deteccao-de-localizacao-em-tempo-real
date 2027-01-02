/* Liga a página ao servidor do site */
{
const EP = 8000; let tag = "", ult = null, parado = false, falhas = 0; const ouve = [];
const id = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => "abcdefghijklmnopqrstuvwxyz012345"[b & 31]).join("");
let chave = ""; try { chave = localStorage.getItem("dmovies-aparelho") || ""; } catch {}
if (!/^[0-9a-f]{32}$/.test(chave)) { chave = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join(""); try { localStorage.setItem("dmovies-aparelho", chave); } catch {} }
const avisa = o => { const s = JSON.stringify(o.pega(ult)); if (s !== o.s) { o.s = s; o.ok(o.pega(ult)); } };
async function puxa() {
  if (parado) return; parado = true;
  try {
    const r = await fetch("/api/dados", { headers: { "x-aparelho": chave, ...(tag && { "if-none-match": tag }) }, cache: "no-store" });
    if (r.status !== 304) { if (!r.ok) throw 0; ult = await r.json(); tag = r.headers.get("etag") || ""; ouve.forEach(avisa); }
    falhas = 0;
  } catch { if (++falhas === 3 && !ult) ouve.forEach(o => o.erro?.()); }
  parado = false;
}
const envia = async (m, u, v) => {
  const r = await fetch(u, { method: m, headers: { "content-type": "application/json", "x-aparelho": chave }, body: v ? JSON.stringify(v) : undefined });
  if (!r.ok) throw { code: r.status === 403 ? "invalid_argument" : r.status === 409 || r.status === 404 ? "parado" : r.status === 429 ? "cheio" : "falha" };
  while (parado) await new Promise(r => setTimeout(r, 50));
  await puxa();
};
const meta = { fromCache: false };
const assina = (pega, ok, erro) => { const o = { pega, ok: v => ok(v), erro }; ouve.push(o); if (ult) avisa(o); };
const doc = p => { const i = p.split("/")[1], eu = p === "equipe/eu", u = eu ? "/api/eu" : "/api/" + p;
  return { id: i, set: v => envia("PUT", u, v), delete: () => envia("DELETE", u),
    onSnapshot: (ok, e) => assina(d => d.eu, v => ok({ exists: !!v, data: () => v, metadata: meta }), e) }; };
const db = { doc, collection: n => ({ doc: () => doc(n + "/" + id()),
  onSnapshot: (ok, e) => assina(d => d[n] ?? [], v => ok({ docs: v.map(({ id, ...o }) => ({ id, data: () => o })), metadata: meta }), e) }) };
const pronto = (async () => { for (let i = 0; i < 3 && !ult; i++) { await puxa(); if (!ult) await new Promise(r => setTimeout(r, 1200)); } })();
const dono = async () => { await pronto; return !!ult?.dono; };
window.dados = { db, user: { isOwner: dono, canEdit: dono, can: dono },
  geo: async q => { const r = await fetch("/api/geo?q=" + encodeURIComponent(q)); if (!r.ok) throw { code: r.status === 403 ? "invalid_argument" : "falha" }; return r.json(); },
  senha: async (convite, nova) => (await fetch("/api/senha", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ convite, nova }) })).status,
  entrar: async senha => (await fetch("/api/entrar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ senha }) })).status };
setInterval(() => { if (!document.hidden) puxa(); }, EP);
document.addEventListener("visibilitychange", () => { if (!document.hidden) puxa(); });
}
