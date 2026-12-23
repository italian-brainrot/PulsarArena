import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "spinner",
  shape: "spinner",
  r: 10,
  hp: 4,
  speed: 70,
  score: 40,
  color: C.hot,
  wave: { unlock: 9, weight: 3, cost: 4, focuses: ["spinners"] },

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
    e.vx = lerp(e.vx, nx * sp, STEER);
    e.vy = lerp(e.vy, ny * sp, STEER);
    e.rot += 1.9 * edt;
    e.fireT -= edt;
    if (e.fireT <= 0) {
      for (let k = 0; k < 4; k++)
        fireEbullet(e.x, e.y, e.rot + (k * Math.PI) / 2, 150 * diff.speed);
      e.fireT = 1.5;
    }
  },
};
