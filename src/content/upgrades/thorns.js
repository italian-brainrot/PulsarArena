import { C } from "../../palette.js";

export default {
  id: "thorns",
  name: "STATIC FIELD",
  icon: "thorns",
  color: C.violet,
  desc: "Damage aura around your ship",
  flavor: "Do not touch the pilot.",
  apply(P) {
    P.thorns += 1;
  },
};
