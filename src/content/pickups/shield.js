import { C } from "../../palette.js";

export default {
  id: "shield",
  name: "SHIELD",
  letter: "S",
  weight: 0.16,
  apply({ player, diff, addScore, showPopup, syncLives }) {
    if (player.shield) {
      addScore(Math.round(200 * diff.score));
      showPopup("SHIELD MAX +200", C.gold, 13);
    }
    player.shield = true;
    syncLives();
  },
};
