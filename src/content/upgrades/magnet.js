import { C } from "../../palette.js";

export default {
  id: "magnet",
  name: "TRACTOR FIELD",
  icon: "magnet",
  color: C.blue,
  desc: "Cache magnet range ×1.5",
  flavor: "The loot comes to you.",
  apply(P) {
    P.magnet *= 1.5;
  },
};
