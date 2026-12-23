// Copy this file, then add its import and list entry in index.js.
// icon is a key from content/icons.js; apply receives the player object.
import { C } from "../../palette.js";

export default {
  id: "your-upgrade",
  name: "YOUR UPGRADE",
  icon: "bolt",
  color: C.cyan,
  desc: "A clear, player-facing effect",
  flavor: "A short line shown on the card.",
  apply(player) {
    player.dmg += 1;
  },
};
