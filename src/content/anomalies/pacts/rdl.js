export default {
  code: "RDL",
  name: "REDLINE",
  buff: "×2.2 fire rate",
  pen: "×0.6 move speed",
  flavor: "The barrel glows. The engines do not.",
  apply({ player }) {
    player.fireRate *= 2.2;
    player.speed *= 0.6;
  },
};
