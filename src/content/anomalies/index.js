import { pick } from "../../utils.js";
import { PACTS } from "./pacts/index.js";
import { WEAPONS } from "./weapons/index.js";
import { BOONS } from "./boons/index.js";

export { PACTS, WEAPONS, BOONS };
export { getShotProfile } from "./shot-profile.js";

export function rollAnomaly(random = Math.random) {
  const r = random();
  if (r < 0.5) return { type: "PACT", def: pick(PACTS, random) };
  // Protocols are permanent stackable modifiers, not replacements. Keep pacts
  // at 50% and protocols at 8%, with boons making up the remaining 42%.
  if (r < 0.58) return { type: "WEAPON", def: pick(WEAPONS, random) };
  return { type: "BOON", def: pick(BOONS, random) };
}
