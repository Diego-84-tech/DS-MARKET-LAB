import { api } from "../api.mjs";
import { store } from "../store.mjs";
export default (req) => api(req, store);
export const config = { path: "/api/game" };
