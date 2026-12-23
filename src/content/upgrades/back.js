import { C } from "../../palette.js";

export default {
  id: "back",
  name: "REAR GUARD",
  icon: "back",
  color: C.blue,
  desc: "+1 backward shot",
  flavor: "Cover your six.",
  apply(P) {
    P.backshot += 1;
  },
};
