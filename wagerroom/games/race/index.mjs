import { cars, race } from "../../engines/race.mjs";
export default {
  id: "race",
  version: 1,
  order: 10,
  public: {
    name: "Midnight Drag Series",
    type: "Engine generated",
    icon: "Casino",
    hero: {
      image: "images/race.jpg",
      lines: ["Midnight Drag", "Series"],
      caption: "Quarter mile · Race on demand",
      action: "View race",
    },
    options: cars.map((c) => c.name),
    stats: cars.map((c) => c.hp + " hp · " + c.weight + " lb · " + c.drive),
    rules:
      "Quarter mile. Reaction time plus elapsed time decides the winner. A dead heat returns your stake.",
    returns: [2, 2],
  },
  run: race,
};
