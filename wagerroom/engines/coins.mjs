export function coins(random) {
  const flips = Array.from({ length: 10 }, () => (random() < 0.5 ? "H" : "T"));
  const heads = flips.filter((v) => v === "H").length;
  return {
    flips,
    winner: heads > 5 ? 0 : 1,
    detail: heads + " heads · " + (10 - heads) + " tails",
  };
}
