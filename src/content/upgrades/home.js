import { C } from "../../palette.js";

export default {
  id: "home",
  name: "SEEKER ROUNDS",
  icon: "home",
  color: C.mint,
  desc: "Bullets home in on targets",
  flavor: "Fire and forget.",
  apply(P) {
    P.homing += 1;
  },
};
