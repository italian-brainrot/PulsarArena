import { C } from "../../palette.js";

export default {
  id: "split",
  name: "FRACTURE",
  icon: "split",
  color: C.cyan,
  desc: "Hits split into shards (+10%)",
  flavor: "Bullets that breed.",
  apply(P) {
    P.splitshot += 1;
  },
};
