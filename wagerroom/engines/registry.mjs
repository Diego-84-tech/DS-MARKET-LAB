import { cars, race } from "./race.mjs";
import { coins } from "./coins.mjs";
import { math, grade } from "./quiz.mjs";
export const games = {
  race: {
    name: "Midnight Drag Series",
    type: "Engine generated",
    options: cars.map((c) => c.name),
    stats: cars.map((c) => c.hp + " hp · " + c.weight + " lb · " + c.drive),
    rules:
      "Quarter mile. Reaction time plus elapsed time decides the winner. A dead heat returns your stake.",
    run: race,
    returns: [2, 2],
  },
  coins: {
    name: "10 Coin Flip",
    type: "Engine generated",
    options: ["More heads", "Five or fewer heads"],
    rules: "Ten independent flips. Six or more heads wins the first option.",
    run: coins,
    returns: [2.5, 1.55],
  },
  math: {
    name: "Speed Math",
    type: "Pop Quiz",
    options: ["50+ correct"],
    rules:
      "100 arithmetic questions. Get at least 50 right in 60 seconds. The timer keeps running if you leave.",
    run: math,
    grade,
    returns: [2],
  },
};
export const catalog = Object.fromEntries(
  Object.entries(games).map(([id, { run, grade, ...v }]) => [id, v]),
);
