import { createHash, createHmac, timingSafeEqual } from "node:crypto";
const json = (v, status = 200, headers = {}) => Response.json(v, { status, headers: { "cache-control": "no-store", ...headers } });
const igual = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const assina = (exp, senha) => createHmac("sha256", senha).update("dono:" + exp).digest("hex");
const DIAS = 90;

export async function entrar(req, senha) {
  if (!senha) return json({ erro: "sem senha configurada" }, 503);
  const b = await req.json().catch(() => null);
  if (typeof b?.senha !== "string" || !igual(b.senha, senha)) return json({ erro: "senha" }, 401);
  const exp = Date.now() + DIAS * 864e5;
  return json({ ok: true }, 200, { "set-cookie": `dono=${exp}.${assina(exp, senha)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}` });
}
function ehDono(req, senha) {
  const m = /(?:^|;\s*)dono=(\d+)\.([0-9a-f]{64})/.exec(req.headers.get("cookie") || "");
  return !!senha && !!m && +m[1] > Date.now() && igual(m[2], assina(m[1], senha));
}
// cada navegador manda uma chave própria; o servidor guarda só o resumo dela em quem ele cadastrou
const aparelho = req => { const k = req.headers.get("x-aparelho") || ""; return /^[0-9a-f]{32}$/.test(k) ? createHash("sha256").update(k).digest("hex") : ""; };
const coord = o => Number.isFinite(o?.lat) && Number.isFinite(o?.lng) && Math.abs(o.lat) <= 90 && Math.abs(o.lng) <= 180;
const txt = (v, n) => String(v ?? "").slice(0, n);
const dias = (o, re) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, v]) => re.test(k) && Array.isArray(v)).slice(0, 400)
  .map(([k, v]) => [k, v.filter(s => /^\d\d:\d\d-\d\d:\d\d$/.test(s)).slice(0, 3)]));

export async function api(req, store, senha, { google = "", busca = fetch } = {}) {
  const url = new URL(req.url), path = url.pathname, dono = ehDono(req, senha), mt = req.method;
  // chave de navegador: é pública por natureza, a proteção é a restrição por site no Google Cloud
  if (path === "/api/config" && mt === "GET") return json({ google: google || "" });
  if (path === "/api/dados" && mt === "GET") {
    const { blobs } = await store.list();
    const docs = await Promise.all(blobs.map(async b => [b.key, await store.get(b.key, { type: "json" })]));
    const v = { dono, eu: null, pontos: [], dispositivos: [] }, pos = new Map(docs.filter(([k]) => k.startsWith("dpos/")).filter(([, d]) => coord(d)).map(([k, { de, ...d }]) => [k.slice(5), d]));
    const ap = aparelho(req);
    for (const [k, d] of docs) if (d) {
      if (k === "eu") v.eu = d;
      else if (k.startsWith("pontos/")) v.pontos.push({ ...d, id: k.slice(7) });
      // visitante só recebe os dispositivos dele e os que estão no mapa
      else if (k.startsWith("disp/") && (dono || (ap && d.ap === ap) || pos.get(k.slice(5)))) v.dispositivos.push({ nome: d.nome, tipo: d.tipo, meu: dono || (!!ap && d.ap === ap), id: k.slice(5), pos: pos.get(k.slice(5)) ?? null });
    }
    v.dispositivos.sort((a, b) => a.id < b.id ? -1 : 1);
    v.pontos.sort((a, b) => a.id < b.id ? -1 : 1);
    const tag = '"' + createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 24) + '"';
    if (req.headers.get("if-none-match") === tag) return new Response(null, { status: 304, headers: { etag: tag } });
    return json(v, 200, { etag: tag });
  }
  // dispositivos não pedem senha: cada aparelho cuida só do que cadastrou, e o dono cuida de todos
  const dp = /^\/api\/dispositivos\/([a-z0-9]{6,40})(\/pos)?$/.exec(path);
  if (dp) return dispositivo(req, store, dp[1], !!dp[2], dono);
  if (!dono) return json({ erro: "permissao" }, 403);
  if (path === "/api/geo" && mt === "GET") {
    try { return json(await geo(txt(url.searchParams.get("q"), 200), busca)); } catch { return json({ erro: "busca" }, 502); }
  }
  const id = /^\/api\/pontos\/([a-z0-9]{6,40})$/.exec(path)?.[1], key = path === "/api/eu" ? "eu" : id && "pontos/" + id;
  if (!key) return json({ erro: "caminho" }, 404);
  if (mt === "DELETE") { await store.delete(key); return json({ ok: true }); }
  if (mt !== "PUT") return json({ erro: "metodo" }, 405);
  const b = await req.json().catch(() => null);
  if (!coord(b)) return json({ erro: "posicao" }, 400);
  if (key === "eu") await store.setJSON(key, { lat: b.lat, lng: b.lng, at: Date.now() });
  else {
    if (!txt(b.nome, 80).trim()) return json({ erro: "nome" }, 400);
    const logo = typeof b.logo === "string" && b.logo.length < 200000 && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(b.logo) ? b.logo : "";
    await store.setJSON(key, { nome: txt(b.nome, 80), tipo: txt(b.tipo, 30), end: txt(b.end, 160), obs: txt(b.obs, 400), lat: b.lat, lng: b.lng, logo, sem: dias(b.sem, /^[0-6]$/), ex: dias(b.ex, /^\d{4}-\d\d-\d\d$/) });
  }
  return json({ ok: true });
}

const MAX_TOTAL = 100, MAX_APARELHO = 5; // sem senha, o limite evita encher o mapa
/* Cadastro (disp/) e posição (dpos/) ficam separados: mudar o nome num aparelho não desfaz a posição enviada por outro */
async function dispositivo(req, store, id, ehPos, dono) {
  const mt = req.method, cad = "disp/" + id, pos = "dpos/" + id, ap = aparelho(req), atual = await store.get(cad, { type: "json" });
  if (!dono && (!ap || (atual && atual.ap !== ap))) return json({ erro: "permissao" }, 403);
  if (mt === "DELETE") { if (!ehPos) await store.delete(cad); await store.delete(pos); return json({ ok: true }); }
  if (mt !== "PUT") return json({ erro: "metodo" }, 405);
  const b = await req.json().catch(() => null);
  if (ehPos) {
    // "de" é o navegador autorizado a enviar o GPS; Parar, Marcar no mapa ou outro aparelho cancelam a autorização
    const de = txt(b?.de, 40), inicia = !!de && b.inicia === true;
    if (!inicia && !coord(b)) return json({ erro: "posicao" }, 400);
    if (!atual) return json({ erro: "dispositivo" }, 404);
    if (inicia) { await store.setJSON(pos, { de }); return json({ ok: true }); }
    if (de && (await store.get(pos, { type: "json" }))?.de !== de) return json({ erro: "parado" }, 409);
    await store.setJSON(pos, { ...(de && { de }), lat: b.lat, lng: b.lng, prec: Number.isFinite(b.prec) && b.prec >= 0 ? Math.round(b.prec) : 0, at: Date.now() });
  } else {
    if (!txt(b?.nome, 40).trim()) return json({ erro: "nome" }, 400);
    if (!atual && !dono) {
      const { blobs } = await store.list({ prefix: "disp/" });
      const outros = blobs.length < MAX_TOTAL ? await Promise.all(blobs.map(b => store.get(b.key, { type: "json" }))) : null;
      if (!outros || outros.filter(d => d?.ap === ap).length >= MAX_APARELHO) return json({ erro: "limite" }, 429);
    }
    await store.setJSON(cad, { ap: atual ? atual.ap : ap, nome: txt(b.nome, 40).trim(), tipo: ["celular", "rayban", "quest"].includes(b.tipo) ? b.tipo : "outro" });
  }
  return json({ ok: true });
}

/* Endereço digitado à brasileira -> tentativas, da mais exata para a mais ampla */
export function tentativas(q) {
  const cep = /\b(\d{5})-?(\d{3})\b/.exec(q);
  const s = q.replace(/\([^)]*\)/g, " ").replace(/\b(CEP:?\s*)?\d{5}-?\d{3}\b/gi, " ").replace(/\bR\.\s*/i, "Rua ").replace(/\bAv\.?\s+/i, "Avenida ").replace(/\s+/g, " ").replace(/[\s,–-]+$/, "").trim();
  const cid = /([^,\-–]+?)\s*[-–,/]\s*([A-Z]{2})\b\s*,?\s*(?:Brasil)?\s*$/.exec(s);
  const cidade = cid ? cid[1].trim() : "", uf = cid ? cid[2] : "";
  // número depois de vírgula ou "nº"; sem vírgula, o primeiro que não faça parte do nome ("25 de Março")
  const n = /^(.+?)\s*(?:,\s*(?:n[ºo°.]*\s*)?|\sn[ºo°.]+\s*)(\d{1,5})\b/i.exec(s) || /^(\D+?(?:\d+ de \D+?)?)\s+(\d{1,5})\b(?! de )/i.exec(s);
  const rua = (n ? n[1] : s.split(/,| [-–] /)[0]).trim(), num = n ? n[2] : "";
  const onde = [cidade || "São Paulo", uf || "SP"].join(", "), t = [];
  if (num) t.push({ q: `${rua}, ${num}, ${onde}`, num });
  t.push({ q: s.replace(/\s[-–]\s/g, ", "), num });
  t.push({ q: `${rua}, ${onde}`, num });
  if (cep) t.push({ q: `${cep[1]}-${cep[2]}`, num, cep: true });
  return t.filter((x, i) => t.findIndex(y => y.q === x.q) === i);
}
async function geo(q, busca) {
  if (q.trim().length < 5) return { achou: false };
  for (const [i, t] of tentativas(q).entries()) {
    if (i) await new Promise(r => setTimeout(r, 1000)); // limite de 1 busca por segundo do OpenStreetMap
    const u = "https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ q: t.q, format: "jsonv2", addressdetails: "1", limit: "1", countrycodes: "br", "accept-language": "pt-BR" });
    const r = await busca(u, { headers: { "user-agent": "mapa-estabelecimentos/1.0" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error("geo " + r.status);
    const x = (await r.json())[0];
    if (!x || (!t.cep && !x.address?.road && !x.address?.house_number)) continue;
    return { achou: true, lat: +(+x.lat).toFixed(6), lng: +(+x.lon).toFixed(6), exato: !!t.num && x.address?.house_number === t.num, nome: txt(x.display_name, 200) };
  }
  return { achou: false };
}
