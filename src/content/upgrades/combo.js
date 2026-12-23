import { C } from "../../palette.js";

export default {
  id: "combo",
  name: "MOMENTUM",
  icon: "hour",
  color: C.lime,
  desc: "Combo window +0.9s",
  flavor: "Time bends for the ruthless.",
  apply(P) {
    P.comboWin += 0.9;
  },
};
