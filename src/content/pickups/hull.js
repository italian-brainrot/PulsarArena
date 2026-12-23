import { C } from "../../palette.js";

export default {
  id: "hull",
  name: "HULL +1",
  letter: "+",
  weight: 0.1,
  apply({ player, syncLives }) {
    player.lives++;
    syncLives();
  },
};
