import { tick } from "../engine.mjs";
import { store } from "../store.mjs";
export default async () => {
  await store(tick);
  return new Response(null, { status: 204 });
};
export const config = { schedule: "* * * * *" };
