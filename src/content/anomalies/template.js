// Anomaly examples for pacts/, weapons/, and boons/.
// Add the chosen definition to that folder's index.js registry.

export const pactTemplate = {
  code: "NEW",
  name: "NEW PACT",
  buff: "A permanent benefit",
  pen: "A permanent cost",
  flavor: "A short warning.",
  apply({ player }) {
    player.dmg *= 2;
  },
};

export const weaponTemplate = {
  code: "NEW",
  id: "new-protocol",
  name: "NEW PROTOCOL",
  buff: "What each stack does",
  pen: "The stacking cost",
  flavor: "A short description.",
  applyProfile(profile, count, player) {
    profile.dmgMul *= Math.pow(2, count);
    // Optional onAccept({ player, stacks, setHelixRotation, ... }).
  },
};

export const boonTemplate = {
  code: "NEW",
  name: "NEW BOON",
  buff: "An immediate benefit",
  flavor: "A short description.",
  // Optional displayBuff(api) overrides only the card text; buff remains the
  // stable description stored in the pause-menu record.
  apply({ player, addScore }) {
    addScore(100);
  },
};
