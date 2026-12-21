import modules from "./modules.mjs";
export const games = Object.fromEntries(
  Object.entries(modules).sort(
    ([, a], [, b]) => (a.order ?? 100) - (b.order ?? 100),
  ),
);
export const available = (g) => g && g.enabled !== false;
export function currentCatalog() {
  return Object.fromEntries(
    Object.values(games)
      .filter(available)
      .map((g) => [g.id, { ...g.public, version: g.version }]),
  );
}
export const catalog = currentCatalog();
export function rules(round) {
  const g = games[round.game];
  const version = round.version ?? 1;
  const impl = g?.version === version ? g : g?.previous?.[version];
  if (!impl) throw Error("Unavailable rules for this round");
  return impl;
}
