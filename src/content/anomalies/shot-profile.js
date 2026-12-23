import { WEAPONS } from "./weapons/index.js";

// Each protocol owns its contribution to the shot profile. The profile starts
// with the player's base stats and is composed in registry order.
export function getShotProfile(stacks, player) {
  const profile = {
    rateMul: 1,
    dmgMul: 1,
    spdMul: 1,
    lifeMul: 1,
    sizeMul: 1,
    spreadMul: 1,
    spreadAdd: 0,
    n: player.bullets,
    pierce: player.pierce,
    flags: {},
  };

  for (const weapon of WEAPONS) {
    const count = stacks[weapon.id] || 0;
    profile[weapon.id] = count;
    if (count && weapon.applyProfile)
      weapon.applyProfile(profile, count, player);
  }

  profile.spread = 0.12 * profile.spreadMul + profile.spreadAdd;
  return profile;
}
