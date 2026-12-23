import { C } from "../../palette.js";

export default {
  id: "size",
  name: "MASS DRIVER",
  icon: "expand",
  color: C.orange,
  desc: "Bullet size ×1.2",
  flavor: "Subtlety is optional.",
  apply(P) {
    P.bulletSize *= 1.2;
  },
};
