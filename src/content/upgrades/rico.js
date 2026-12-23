import { C } from "../../palette.js";

export default {
  id: "rico",
  name: "CAROM",
  icon: "rico",
  color: C.ice,
  desc: "+1 wall bounce per shot",
  flavor: "The arena is a pinball table.",
  apply(P) {
    P.ricochet += 1;
  },
};
