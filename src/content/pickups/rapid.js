import { C } from "../../palette.js";

export default {
  id: "rapid",
  name: "RAPID FIRE",
  letter: "R",
  weight: 0.2,
  apply({ player }) {
    player.rapidT = 10;
  },
};
