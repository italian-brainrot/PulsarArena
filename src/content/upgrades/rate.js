import { C } from "../../palette.js";

export default {
  id: "rate",
  name: "OVERCLOCK",
  icon: "bolt",
  color: C.amber,
  desc: "Fire rate ×1.14",
  flavor: "The trigger hums hotter.",
  apply(P) {
    P.fireRate *= 1.14;
  },
};
