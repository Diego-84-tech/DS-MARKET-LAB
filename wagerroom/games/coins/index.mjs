import { coins } from "../../engines/coins.mjs";
export default {
  id: "coins",
  version: 1,
  order: 20,
  public: {
    name: "10 Coin Flip",
    type: "Engine generated",
    icon: "Casino",
    options: ["More heads", "Five or fewer heads"],
    rules: "Ten independent flips. Six or more heads wins the first option.",
    returns: [2.5, 1.55],
  },
  run: coins,
};
