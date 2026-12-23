import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "phaser",
  shape: "phaser",
  r: 9,
  hp: 3,
  speed: 120,
  score: 35,
  color: C.violet,
  wave: { unlock: 7, weight: 3, cost: 3, focuses: ["weavers", "spinners"] },

  flicker: true,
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
    e.rot += 2 * edt;
    e.phT -= edt;
    if (e.phT <= 0) {
      burst(e.x, e.y, C.violet, 8, 220, 0.4, 2);
      const a = rand(0, TAU),
        dd = rand(150, 230);
      e.x = clamp(px + Math.cos(a) * dd, 20, W - 20);
      e.y = clamp(py + Math.sin(a) * dd, 20, H - 20);
      e.spawnT = 0.22;
      e.phT = 2.2;
      burst(e.x, e.y, C.violet, 8, 220, 0.4, 2);
    }
  },
};
