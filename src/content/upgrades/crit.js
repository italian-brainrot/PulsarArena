import { C } from "../../palette.js";

export default {
  id: "crit",
  name: "CRIT MATRIX",
  icon: "star",
  color: C.magenta,
  desc: "+10% crit chance",
  flavor: "Luck, weaponized.",
  apply(P) {
    P.crit = Math.min(1, P.crit + 0.1);
  },
};
