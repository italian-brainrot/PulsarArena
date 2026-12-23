import { C } from "../../palette.js";

export default {
  id: "leech",
  name: "VAMPIRIC CORE",
  icon: "drop",
  color: C.mint,
  desc: "+4% chance kills repair hull",
  flavor: "Their end is your beginning.",
  apply(P) {
    P.lifesteal += 1;
  },
};
