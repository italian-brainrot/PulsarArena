import { C } from "../../palette.js";

export default {
  id: "chain",
  name: "ARC CASCADE",
  icon: "chain",
  color: C.amber,
  desc: "Kills chain lightning (+12%, +1 hop)",
  flavor: "One death becomes many.",
  apply(P) {
    P.chain += 1;
  },
};
