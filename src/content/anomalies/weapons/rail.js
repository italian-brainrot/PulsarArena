export default {
  code: "RAIL",
  id: "rail",
  name: "RAILGUN PROTOCOL",
  buff: "Hyper-velocity rounds: ×6 damage · infinite pierce · ×1.6 speed per stack. Scales with SPLIT BARREL.",
  pen: "×0.35 fire rate per stack · stacks with every protocol",
  flavor: "A single line, drawn through everything.",
  applyProfile(profile, count) {
    profile.rateMul *= Math.pow(0.35, count);
    profile.dmgMul *= Math.pow(6, count);
    profile.spdMul *= Math.pow(1.6, count);
    profile.lifeMul *= Math.pow(1.4, count);
    profile.sizeMul *= Math.pow(1.8, count);
    profile.spreadMul *= Math.pow(0.07 / 0.12, count);
    profile.pierce = Infinity;
  },
};
