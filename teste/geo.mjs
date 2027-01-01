import { createHmac } from "node:crypto"; import { execFileSync } from "node:child_process"; import { api } from "../lib/api.mjs";
const e = Date.now() + 1e6, k = `dono=${e}.${createHmac("sha256", "t").update("dono:" + e).digest("hex")}`;
const busca = async (u, o) => new Response(execFileSync("curl", ["-sS", "-f", "-m", "10", "-A", o.headers["user-agent"], u]));
for (const q of ["Avenida Paulista, 1578 - Bela Vista, São Paulo - SP, 01310-200", "Rua 25 de Março, 500, São Paulo - SP"]) { console.log(q, await (await api(new Request("http://x/api/geo?q=" + encodeURIComponent(q), { headers: { cookie: k } }), null, "t", { busca })).json()); await new Promise(r => setTimeout(r, 1100)); }
