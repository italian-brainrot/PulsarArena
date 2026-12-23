import { C } from "../../palette.js";

export default {
  id: "bounty",
  name: "BOUNTY LEDGER",
  icon: "coin",
  color: C.gold,
  desc: "All score ×1.18",
  flavor: "Command pays for results.",
  apply(P) {
    P.scoreMul *= 1.18;
  },
};
