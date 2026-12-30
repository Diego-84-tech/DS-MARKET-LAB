import { update } from "../store.mjs";
export default async () => {
  await update("tick");
  return new Response(null, { status: 204 });
};
export const config = { schedule: "*/5 * * * *" };
