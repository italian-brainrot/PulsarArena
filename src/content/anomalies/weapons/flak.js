export default {
  code: "FLAK",
  id: "flak",
  name: "FLAK PROTOCOL",
  buff: "Every shot detonates on impact and at end of flight. Each stack adds another blast.",
  pen: "×0.9 fire rate per stack · stacks with every protocol",
  flavor: "The air itself is ammunition.",
  applyProfile(profile, count) {
    profile.rateMul *= Math.pow(0.9, count);
    profile.flags.flak = count;
  },
};
