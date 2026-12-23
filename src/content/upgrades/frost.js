import { C } from "../../palette.js";

export default {
  id: "frost",
  name: "CRYO ROUNDS",
  icon: "frost",
  color: C.ice,
  desc: "Hits slow enemies (+12%)",
  flavor: "Winter, delivered at 720 m/s.",
  apply(P) {
    P.frost += 1;
  },
};
