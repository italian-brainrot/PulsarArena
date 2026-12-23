import { C } from "../../palette.js";

export default {
  id: "stab",
  name: "STABILIZER",
  icon: "shield",
  color: C.lime,
  desc: "+1 combo save per wave",
  flavor: "Grace under fire.",
  apply(P) {
    P.stabPerWave += 1;
    P.stabCharges += 1;
  },
};
