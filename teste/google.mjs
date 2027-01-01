/* Confere o fundo do Google com uma chave falsa (deve voltar ao mapa próprio) e no modo de desenvolvimento, sem chave */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/")("playwright"), T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };
const srv = http.createServer((q, s) => { const p = q.url.split("?")[0]; if (p === "/api/config") return s.end('{"google":"CHAVEFALSA"}'); if (p === "/api/dados") return s.end('{"dono":false,"eu":{"lat":-23.5614,"lng":-46.6558,"at":1},"pontos":[]}'); const f = "public" + (p === "/" ? "/index.html" : p); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": T[path.extname(f)] || "" }); s.end(fs.readFileSync(f)); }).listen(8898);
const b = await chromium.launch();
await Promise.all(["falsa", "dev"].map(async m => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on("pageerror", e => console.log(m, "ERRO", e.message)); p.on("console", x => x.type() === "error" && console.log(m, x.text().slice(0, 150)));
  if (m === "dev") await p.addInitScript(() => { const a = Element.prototype.append; Element.prototype.append = function (...n) { for (const x of n) if (x.src?.includes("CHAVEFALSA")) x.src = x.src.replace("key=CHAVEFALSA&", ""); return a.apply(this, n); }; });
  await p.goto("http://localhost:8898/"); await p.waitForTimeout(12000); console.log(m, "fundo Google:", await p.evaluate(() => document.documentElement.classList.contains("g")), "botão:", await p.isVisible("#sat"));
  await p.mouse.move(150, 400); await p.mouse.down(); await p.mouse.move(210, 460, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(3000); await p.screenshot({ path: `${process.env.OUT}/g-${m}.png` }); }));
await b.close(); srv.close();
