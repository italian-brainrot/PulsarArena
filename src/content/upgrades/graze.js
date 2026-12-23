import { C } from "../../palette.js";

export default {
  id: "graze",
  name: "DAREDEVIL",
  icon: "spark",
  color: C.hot,
  desc: "Wider grazes, graze score ×1.6",
  flavor: "Close enough to feel the heat.",
  apply(P) {
    P.grazeR += 8;
    P.grazeMul *= 1.6;
  },
};
