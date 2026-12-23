import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "weaver",
  shape: "weaver",
  r: 9,
  hp: 2,
  speed: 142,
  score: 15,
  color: C.lime,
  wave: { unlock: 2, weight: 7, cost: 2, focuses: ["weavers"] },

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
      const s = Math.sin(e.t * 3.4 + e.phase) * sp * 0.9;
      e.vx = lerp(e.vx, nx * sp - ny * s, STEER);
      e.vy = lerp(e.vy, ny * sp + nx * s, STEER);
      e.rot += 3 * edt;
    }
  },
};
