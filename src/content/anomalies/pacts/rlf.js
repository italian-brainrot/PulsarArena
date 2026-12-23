export default {
  code: "RLF",
  name: "RAILFEED",
  buff: "+3 pierce · ×1.8 bullet life",
  pen: "×0.7 fire rate",
  flavor: "Every shot is a corridor.",
  apply({ player }) {
    player.pierce += 3;
    player.bulletLife *= 1.8;
    player.fireRate *= 0.7;
  },
};
