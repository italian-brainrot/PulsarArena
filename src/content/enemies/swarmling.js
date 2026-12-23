import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "swarmling",
  shape: "swarmling",
  r: 5.5,
  hp: 1,
  speed: 185,
  score: 4,
  color: C.magenta,
  wave: { unlock: 1, weight: 8, cost: 1, focuses: ["swarm"] },

  cluster: true,
  update(e, edt, g, f) {
    const {
      P,
      W,
      H,
      wave,
      diff,
      bossIdx,
      enemies,
      pending,
      zones,
      fireEbullet,
      makeEnemy,
      spawnPart,
      ring,
      burst,
      spawnPositions,
      showBanner,
      grid,
      S,
    } = g;
    const { steer: STEER, px, py, dx, dy, d, nx, ny, sp, sm } = f;
    {
      const wob = Math.sin(e.t * 6 + e.phase) * 0.5;
      e.vx = lerp(e.vx, (nx - ny * wob) * sp, STEER * 1.4);
      e.vy = lerp(e.vy, (ny + nx * wob) * sp, STEER * 1.4);
      e.rot = Math.atan2(e.vy, e.vx);
    }
  },
};
