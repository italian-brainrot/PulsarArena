export default {
  code: "GLC",
  name: "GLASS CANNON",
  buff: "×3 bullet damage",
  pen: "Hull halved",
  flavor: "Power demands a thinner skin.",
  apply({ player }) {
    player.dmg *= 3;
    player.lives = Math.max(1, Math.ceil(player.lives / 2));
  },
};
