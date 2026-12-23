import { C } from "../../palette.js";

export default {
  id: "pierce",
  name: "LANCE ROUNDS",
  icon: "pierce",
  color: C.violet,
  desc: "Bullets pierce +1 enemy",
  flavor: "Through and through.",
  apply(P) {
    P.pierce += 1;
  },
};
