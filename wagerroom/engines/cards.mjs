import { randomInt } from "node:crypto";

// Each card has a stable index. Four suits per rank, ascending from two to ace.
export function deck() {
  return Array.from({ length: 52 }, (_, id) => ({
    id,
    rank: 2 + Math.floor(id / 4),
    suit: "♣♦♥♠"[id % 4],
  }));
}
export function draw(cards, choose = randomInt) {
  if (!cards.length) throw Error("Empty deck");
  return cards.splice(choose(cards.length), 1)[0];
}
export function dealFlip(choose = randomInt) {
  const cards = deck();
  // Sample uniformly from the 44 playable opening cards. Keep all other
  // 51 cards, including twos and aces, available to the opponent.
  const player = cards.splice(4 + choose(44), 1)[0];
  return { player, echo: draw(cards, choose) };
}
