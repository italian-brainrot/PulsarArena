import { C } from "../../palette.js";

export default {
  id: "det",
  name: "VOLATILE ROUNDS",
  icon: "det",
  color: C.orange,
  desc: "Kills explode (+10%, bigger blast)",
  flavor: "Everything is a bomb eventually.",
  apply(P) {
    P.detonate += 1;
  },
};
