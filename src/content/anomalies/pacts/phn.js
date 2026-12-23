export default {
  code: "PHN",
  name: "PHANTOM DRIVE",
  buff: "×1.8 move speed",
  pen: "×0.6 fire rate",
  flavor: "Untouchable. Unarmed-ish.",
  apply({ player }) {
    player.speed *= 1.8;
    player.fireRate *= 0.6;
  },
};
