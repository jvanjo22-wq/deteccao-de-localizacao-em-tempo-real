import { getStore } from "@netlify/blobs";
import { api } from "../../lib/api.mjs";
export default req => api(req, getStore({ name: "mapa", consistency: "strong" }), Netlify.env.get("SENHA_DONO"));
export const config = { path: ["/api/dados", "/api/geo", "/api/eu", "/api/pontos/:id"] };
