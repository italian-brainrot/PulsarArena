export default {
  code: "BLD",
  name: "BLOOD TITHE",
  buff: "×2.5 all score",
  pen: "Combo window ×0.5",
  flavor: "The ledger drinks first.",
  apply({ player }) {
    player.scoreMul *= 2.5;
    player.comboWin *= 0.5;
  },
};
