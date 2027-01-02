import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { api, entrar } from "../lib/api.mjs";
const { chromium } = createRequire("/")("playwright"); export const assert = (c, m) => { console.log(c ? "ok  " : "FALHOU", m); if (!c) process.exitCode = 1; };
export const M = new Map(), store = { list: async ({ prefix = "" } = {}) => ({ blobs: [...M.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }), get: async k => JSON.parse(M.get(k) ?? "null"), setJSON: async (k, v) => { M.set(k, JSON.stringify(v)); }, delete: async k => { M.delete(k); } };
export const modo = { exato: true }; const busca = async () => Response.json([{ lat: "-23.561414", lon: "-46.655881", display_name: "Avenida Paulista, São Paulo", address: { road: "Avenida Paulista", ...(modo.exato ? { house_number: "1578" } : {}) } }]);
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json" };
const PORTA = +process.env.PORTA || 8899;
export const srv = http.createServer(async (q, s) => { const u = `http://localhost:${PORTA}` + q.url, p = new URL(u).pathname;
  if (p.startsWith("/api/")) { const c = []; for await (const x of q) c.push(x); const r = new Request(u, { method: q.method, headers: q.headers, body: c.length ? Buffer.concat(c) : undefined });
    const o = p === "/api/entrar" ? await entrar(r, "certa") : await api(r, store, "certa", { busca }); s.writeHead(o.status, Object.fromEntries(o.headers)); return s.end(Buffer.from(await o.arrayBuffer())); }
  const f = path.join("public", p === "/" || p === "/joao" ? "index.html" : p); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": T[path.extname(f)] || "" }); s.end(fs.readFileSync(f)); }).listen(PORTA);
export const br = await chromium.launch();
export const mk = async o => { const c = await br.newContext({ viewport: { width: 390, height: 844 }, ...o }); await c.route(u => u.hostname !== "localhost", r => r.abort()); c.setDefaultTimeout(4000); const p = await c.newPage(); p.on("pageerror", e => assert(false, "erro na página: " + e.message)); await p.goto(`http://localhost:${PORTA}/`); await p.waitForTimeout(1500); return [c, p]; };
