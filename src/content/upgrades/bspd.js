import { C } from "../../palette.js";

export default {
  id: "bspd",
  name: "VELOCITY",
  icon: "vel",
  color: C.ice,
  desc: "Bullet speed ×1.15",
  flavor: "They will not see it coming.",
  apply(P) {
    P.bulletSpeed *= 1.15;
  },
};
