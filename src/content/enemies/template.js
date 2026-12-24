// Copy this file to a new name, then add its import and list entry in index.js.
// Stats and wave metadata live here; no other enemy file needs to be edited.
import { C } from "../../palette.js";

export default {
  id: "your-enemy",
  shape: "drone", // Reuse a built-in shape or provide drawShape(g, r, color).
  r: 12,
  hp: 3,
  speed: 120,
  score: 25,
  color: C.cyan,
  wave: {
    unlock: 1,
    weight: 5,
    cost: 2,
    focuses: ["swarm"], // Must match an id in content/waves.js.
  },

  // Optional combat/spawn metadata:
  // oneShot: true, // Ignore wave health scaling and elite health rolls.
  // cluster: true, clusterAfter: 21, clusterSize: 4,

  // Optional: omit update() for the engine's default chase behavior.
  // g contains engine services; f contains shared movement/frame values.
  update(e, dt, g, f) {
    // Example: fire one aimed bullet whenever the attack timer expires.
    e.atkT -= dt;
    if (e.atkT <= 0) {
      g.fireEbullet(e.x, e.y, Math.atan2(f.dy, f.dx), 180 * g.diff.speed);
      e.atkT = 2;
    }
  },

  // Optional death hook: onKill(e, api, depth, noSplit).
  // Optional sprite hooks: drawShape(g, r, color), decorate(g, r, color).
};
