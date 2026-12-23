import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "turret",
  shape: "turret",
  r: 11,
  hp: 3,
  speed: 92,
  score: 35,
  color: C.red,
  wave: { unlock: 5, weight: 4, cost: 3, focuses: ["ranged"] },

  muzzle: true,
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
      let tx = 0,
        ty = 0;
      if (d > 320) {
        tx = nx;
        ty = ny;
      } else if (d < 240) {
        tx = -nx;
        ty = -ny;
      } else {
        const s = e.phase > Math.PI ? 1 : -1;
        tx = -ny * s * 0.7;
        ty = nx * s * 0.7;
      }
      e.vx = lerp(e.vx, tx * sp, STEER);
      e.vy = lerp(e.vy, ty * sp, STEER);
      e.rot += angDiff(Math.atan2(dy, dx), e.rot) * Math.min(1, edt * 5);
      e.fireT -= edt;
      if (e.fireT <= 0) {
        fireEbullet(
          e.x + Math.cos(e.rot) * e.r * 1.4,
          e.y + Math.sin(e.rot) * e.r * 1.4,
          e.rot,
          210 * diff.speed,
        );
        e.fireT = Math.max(1.2, 2.4 - wave * 0.04);
      }
    }
  },
};
