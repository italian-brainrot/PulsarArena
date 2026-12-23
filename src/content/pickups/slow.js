import { C } from "../../palette.js";

export default {
  id: "slow",
  name: "SLOW-FIELD",
  letter: "L",
  weight: 0.18,
  apply({ player }) {
    player.slowT = 4;
  },
};
