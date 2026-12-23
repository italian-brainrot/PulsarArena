import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "orbiter",
  shape: "orbiter",
  r: 9,
  hp: 3,
  speed: 150,
  score: 35,
  color: C.lime,
  wave: { unlock: 6, weight: 4, cost: 3, focuses: ["weavers", "spinners"] },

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
      const radial = clamp((d - 190) * 2, -sp, sp);
      const s = e.phase > Math.PI ? 1 : -1;
      e.vx = lerp(e.vx, nx * radial - ny * sp * 0.8 * s, STEER);
      e.vy = lerp(e.vy, ny * radial + nx * sp * 0.8 * s, STEER);
      e.rot += 2.5 * edt;
      e.fireT -= edt;
      if (e.fireT <= 0) {
        fireEbullet(e.x, e.y, Math.atan2(dy, dx), 190 * diff.speed);
        e.fireT = 1.7;
      }
    }
  },
};
