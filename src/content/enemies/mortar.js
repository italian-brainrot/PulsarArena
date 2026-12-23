import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "mortar",
  shape: "mortar",
  r: 11,
  hp: 4,
  speed: 60,
  score: 45,
  color: C.violet,
  wave: { unlock: 10, weight: 3, cost: 4, focuses: ["ranged"] },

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
      if (d > 340) {
        tx = nx;
        ty = ny;
      } else if (d < 260) {
        tx = -nx;
        ty = -ny;
      }
      e.vx = lerp(e.vx, tx * sp, STEER);
      e.vy = lerp(e.vy, ty * sp, STEER);
      e.rot += 1.2 * edt;
      e.fireT -= edt;
      if (e.fireT <= 0) {
        if (zones.length < 30)
          zones.push({
            x: clamp(px + rand(-40, 40), 20, W - 20),
            y: clamp(py + rand(-40, 40), 20, H - 20),
            r: 74,
            t: 1.15,
            max: 1.15,
            dead: false,
          });
        e.fireT = 2.8;
      }
    }
  },
};
