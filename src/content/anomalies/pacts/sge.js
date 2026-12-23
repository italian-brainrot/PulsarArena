export default {
  code: "SGE",
  name: "SIEGE ROUNDS",
  buff: "×2 damage · ×1.7 bullet size",
  pen: "×0.55 bullet speed",
  flavor: "Slow, enormous, inevitable.",
  apply({ player }) {
    player.dmg *= 2;
    player.bulletSize *= 1.7;
    player.bulletSpeed *= 0.55;
  },
};
