export default {
  code: "CRM",
  name: "CRITICAL MASS",
  buff: "+30% crit · crit damage ×2",
  pen: "×0.7 fire rate",
  flavor: "Fewer shots. Ruinous ones.",
  apply({ player }) {
    player.crit = Math.min(1, player.crit + 0.3);
    player.critMul *= 2;
    player.fireRate *= 0.7;
  },
};
