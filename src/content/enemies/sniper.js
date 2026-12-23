import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "sniper",
  shape: "sniper",
  r: 11,
  hp: 3,
  speed: 85,
  score: 45,
  color: C.blue,
  wave: { unlock: 8, weight: 3, cost: 3, focuses: ["ranged"] },

  laser: true,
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
      if (d > 400) {
        tx = nx;
        ty = ny;
      } else if (d < 300) {
        tx = -nx;
        ty = -ny;
      }
      e.vx = lerp(e.vx, tx * sp, STEER);
      e.vy = lerp(e.vy, ty * sp, STEER);
      e.fireT -= edt;
      if (e.fireT > 0.3) e.lockA = Math.atan2(dy, dx);
      e.rot = e.lockA;
      if (e.fireT <= 0) {
        fireEbullet(
          e.x + Math.cos(e.lockA) * e.r * 1.6,
          e.y + Math.sin(e.lockA) * e.r * 1.6,
          e.lockA,
          430 * diff.speed,
        );
        e.fireT = 2.4;
        S.tick();
      }
    }
  },
};
