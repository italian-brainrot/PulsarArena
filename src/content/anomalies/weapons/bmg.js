export default {
  code: "BMG",
  id: "bmg",
  name: "BOOMERANG PROTOCOL",
  buff: "Shots return to you and hit everything twice. +2 pierce · ×1.1 damage per stack.",
  pen: "×0.9 fire rate per stack · stacks with every protocol",
  flavor: "What goes around comes around. Twice.",
  applyProfile(profile, count) {
    profile.rateMul *= Math.pow(0.9, count);
    profile.dmgMul *= Math.pow(1.1, count);
    profile.spreadMul *= Math.pow(0.14 / 0.12, count);
    profile.pierce += count * 2;
    profile.flags.boom = true;
  },
};
