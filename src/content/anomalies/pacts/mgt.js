export default {
  code: "MGT",
  name: "MAGNETAR",
  buff: "×4 magnet · caches last ×1.5",
  pen: "×0.75 all score",
  flavor: "Everything drifts toward you. Even debt.",
  apply({ player }) {
    player.magnet *= 4;
    player.pickLife *= 1.5;
    player.scoreMul *= 0.75;
  },
};
