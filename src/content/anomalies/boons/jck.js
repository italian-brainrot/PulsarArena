import { fmt } from "../../../utils.js";

export default {
  code: "JCK",
  name: "JACKPOT",
  buff: "A massive score payout, paid immediately",
  displayBuff({ player, wave }) {
    return (
      "+" +
      fmt(2500 * Math.max(1, wave) * player.scoreMul) +
      " score, paid immediately"
    );
  },
  flavor: "Someone upstream likes you.",
  apply({ player, wave, addScore }) {
    addScore(Math.round(2500 * Math.max(1, wave) * player.scoreMul));
  },
};
