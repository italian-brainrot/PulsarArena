export default {
  code: "HLX",
  id: "hlx",
  name: "HELIX PROTOCOL",
  buff: "Spiraling rounds: ×1.7 fire rate and a faster spiral per stack.",
  pen: "×0.8 damage per stack · aim becomes a spiral",
  flavor: "Paint the arena in light.",
  applyProfile(profile, count) {
    profile.rateMul *= Math.pow(1.7, count);
    profile.dmgMul *= Math.pow(0.8, count);
  },
  onAccept({ player, stacks, setHelixRotation }) {
    if (!stacks.hlx) setHelixRotation(player.aim);
  },
};
