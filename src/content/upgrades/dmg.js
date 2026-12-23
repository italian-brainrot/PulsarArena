import { C } from "../../palette.js";

export default {
  id: "dmg",
  name: "HEAVY CORE",
  icon: "cross",
  color: C.red,
  desc: "Bullet damage +1",
  flavor: "Every round lands like a verdict.",
  apply(P) {
    P.dmg += 1;
  },
};
