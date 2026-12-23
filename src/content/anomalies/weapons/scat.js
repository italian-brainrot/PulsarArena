export default {
  code: "SCAT",
  id: "scat",
  name: "SCATTERGUN PROTOCOL",
  buff: "Adds a wall of pellets: 8 + 2 per SPLIT BARREL per stack. Devastating up close.",
  pen: "×0.85 fire rate · ×0.45 damage · ×0.42 bullet life per stack",
  flavor: "Personal space, enforced.",
  applyProfile(profile, count, player) {
    profile.rateMul *= Math.pow(0.85, count);
    profile.dmgMul *= Math.pow(0.45, count);
    profile.lifeMul *= Math.pow(0.42, count);
    profile.sizeMul *= Math.pow(0.85, count);
    profile.spreadAdd += 0.43 * count;
    profile.n += count * (6 + player.bullets * 2);
  },
};
