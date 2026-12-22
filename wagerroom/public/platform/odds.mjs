export const rankName = (n) =>
  ({ 11: "J", 12: "Q", 13: "K", 14: "A" })[n] ?? String(n);
export const label = (card) => rankName(card.rank) + card.suit;
export function quote(rank, side, stake) {
  if (
    !Number.isInteger(rank) ||
    rank < 3 ||
    rank > 13 ||
    !["higher", "lower"].includes(side)
  )
    throw Error("Choose higher or lower");
  const wins = 4 * (side === "higher" ? rank - 2 : 14 - rank);
  return {
    wins,
    losses: 48 - wins,
    ties: 3,
    mult: 48 / wins,
    paid: Math.round((stake * 48) / wins),
  };
}
