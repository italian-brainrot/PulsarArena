import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "brood",
  shape: "brood",
  r: 24,
  hp: 14,
  speed: 42,
  score: 120,
  color: C.magenta,
  wave: { unlock: 12, weight: 2, cost: 30, focuses: ["splitters"] },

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
    e.vx = lerp(e.vx, nx * sp, STEER * 0.7);
    e.vy = lerp(e.vy, ny * sp, STEER * 0.7);
    e.rot += 0.6 * edt;
    e.spawnMinT -= edt;
    if (e.spawnMinT <= 0) {
      e.spawnMinT = 2.6;
      for (let k = 0; k < 3; k++) {
        if (enemies.length + pending.length > 2000) break;
        const m = makeEnemy(
          "swarmling",
          clamp(e.x + rand(-24, 24), 10, W - 10),
          clamp(e.y + rand(-24, 24), 10, H - 10),
        );
        m.spawnT = 0.3;
        pending.push(m);
      }
      ring(e.x, e.y, C.magenta, e.r, 300, 0.3, 2);
    }
  },
};
