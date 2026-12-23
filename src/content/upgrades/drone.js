import { C } from "../../palette.js";

export default {
  id: "drone",
  name: "WINGMAN",
  icon: "wing",
  color: C.ice,
  desc: "+1 autonomous drone",
  flavor: "Loyalty, mass-produced.",
  apply(P) {
    P.drones += 1;
  },
};
