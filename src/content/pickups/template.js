// Copy this file, then add its import and list entry in index.js.
export default {
  id: "your-pickup",
  name: "YOUR CACHE",
  letter: "?",
  weight: 0.1,
  apply({ player, addScore, showPopup, syncLives, syncBombs }) {
    player.lives += 1;
    syncLives();
  },
};
