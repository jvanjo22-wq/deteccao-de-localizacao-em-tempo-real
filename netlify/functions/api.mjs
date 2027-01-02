import { getStore } from "@netlify/blobs";
import { api } from "../../lib/api.mjs";
export default req => api(req, getStore({ name: "mapa", consistency: "strong" }), Netlify.env.get("SENHA_DONO"), { cofre: getStore({ name: "acesso", consistency: "strong" }), midia: getStore({ name: "midia", consistency: "strong" }), google: Netlify.env.get("GOOGLE_MAPS_KEY") });
export const config = { path: ["/api/config", "/api/dados", "/api/geo", "/api/eu", "/api/pontos/:id", "/api/midia", "/api/midia/:id", "/api/dispositivos/:id", "/api/dispositivos/:id/pos"] };
