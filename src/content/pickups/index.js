import tri from "./tri.js";
import rapid from "./rapid.js";
import shield from "./shield.js";
import nova from "./nova.js";
import slow from "./slow.js";
import hull from "./hull.js";

export const PICKUP_LIST = [tri, rapid, shield, nova, slow, hull];

export const PICKS = Object.fromEntries(
  PICKUP_LIST.map((definition) => [definition.id, definition]),
);

export function pickPickup(random = Math.random) {
  const r = random();
  let acc = 0;
  for (const definition of PICKUP_LIST) {
    acc += definition.weight;
    if (r <= acc) return definition.id;
  }
  return "tri";
}
