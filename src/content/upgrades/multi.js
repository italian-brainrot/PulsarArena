import { C } from "../../palette.js";

export default {
  id: "multi",
  name: "SPLIT BARREL",
  icon: "fan",
  color: C.cyan,
  desc: "+1 projectile per shot",
  flavor: "Why fire once?",
  apply(P) {
    P.bullets += 1;
  },
};
