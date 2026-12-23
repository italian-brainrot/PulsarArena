import { C } from "../../palette.js";

export default {
  id: "nova",
  name: "NOVA +1",
  letter: "N",
  weight: 0.16,
  apply({ player, diff, addScore, showPopup, syncBombs }) {
    if (player.bombs < player.bombMax) player.bombs++;
    else {
      addScore(Math.round(150 * diff.score));
      showPopup("NOVA MAX +150", C.gold, 13);
    }
    syncBombs();
  },
};
