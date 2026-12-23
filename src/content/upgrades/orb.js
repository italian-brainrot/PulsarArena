import { C } from "../../palette.js";

export default {
  id: "orb",
  name: "ORBITAL BLADE",
  icon: "orbit",
  color: C.lime,
  desc: "+1 orbiting blade",
  flavor: "A personal event horizon.",
  apply(P) {
    P.orbitals += 1;
  },
};
