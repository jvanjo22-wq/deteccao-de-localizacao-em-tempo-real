import { getStore } from "@netlify/blobs";
import { entrar } from "../../lib/api.mjs";
export default req => entrar(req, Netlify.env.get("SENHA_DONO"), getStore({ name: "acesso", consistency: "strong" }));
export const config = { path: "/api/entrar", method: "POST", rateLimit: { action: "rate_limit", aggregateBy: "ip", windowSize: 60, windowLimit: 8 } };
