import { C } from "../../palette.js";

export default {
  id: "tri",
  name: "TRI-SHOT",
  letter: "T",
  weight: 0.2,
  apply({ player }) {
    player.triT = 10;
  },
};
