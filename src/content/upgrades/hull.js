import { C } from "../../palette.js";

export default {
  id: "hull",
  name: "HULL PLATING",
  icon: "heart",
  color: C.magenta,
  desc: "+1 hull",
  flavor: "One more chance to be brilliant.",
  apply(P) {
    P.lives += 1;
  },
};
