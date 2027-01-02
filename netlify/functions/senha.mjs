import { getStore } from "@netlify/blobs";
import { criaSenha } from "../../lib/api.mjs";
export default req => criaSenha(req, Netlify.env.get("SENHA_DONO"), getStore({ name: "acesso", consistency: "strong" }), Netlify.env.get("CONVITE"));
export const config = { path: "/api/senha", method: "POST", rateLimit: { action: "rate_limit", aggregateBy: "ip", windowSize: 60, windowLimit: 8 } };
