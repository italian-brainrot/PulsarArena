import { C } from "../../palette.js";

export default {
  id: "nova",
  name: "NOVA RACK",
  icon: "bomb",
  color: C.amber,
  desc: "+1 nova charge & capacity",
  flavor: "Stored sunshine.",
  apply(P) {
    P.bombMax += 1;
    P.bombs += 1;
  },
};
