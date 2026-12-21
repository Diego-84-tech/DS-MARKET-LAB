// Each lane runs independently. No wager or player information enters this model.
export const cars = [
  { name: "Vortex GT", hp: 720, weight: 3150, launch: 0.16, drive: "AWD" },
  { name: "Phantom RS", hp: 785, weight: 3480, launch: 0.19, drive: "RWD" },
];
export function race(random) {
  const lanes = cars.map((c) => {
    const reaction = Math.round(1000 * (c.launch + random() * 0.16));
    const elapsed = Math.round(
      5825 * (c.weight / c.hp) ** (1 / 3) * (1 + random() * 0.045),
    );
    return { reaction, elapsed, time: reaction + elapsed };
  });
  const margin = lanes[1].time - lanes[0].time;
  return {
    lanes,
    winner: margin === 0 ? -1 : margin > 0 ? 0 : 1,
    detail: lanes
      .map((l, i) => cars[i].name + " " + (l.time / 1000).toFixed(3) + "s")
      .join(" · "),
  };
}
