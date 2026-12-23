import { C } from "../../palette.js";

export default {
  id: "speed",
  name: "ION THRUSTERS",
  icon: "speed",
  color: C.lime,
  desc: "Move speed ×1.09",
  flavor: "Outrun the collapse.",
  apply(P) {
    P.speed *= 1.09;
  },
};
