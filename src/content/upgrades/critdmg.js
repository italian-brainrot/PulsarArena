import { C } from "../../palette.js";

export default {
  id: "critdmg",
  name: "EXECUTIONER",
  icon: "skull",
  color: C.red,
  desc: "Crit damage +0.6×",
  flavor: "Overkill is a strategy.",
  apply(P) {
    P.critMul += 0.6;
  },
};
