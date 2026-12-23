import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "bulwark",
  shape: "bulwark",
  r: 20,
  hp: 9,
  speed: 56,
  score: 60,
  color: C.cyan,
  wave: { unlock: 6, weight: 3, cost: 8, focuses: ["armor"] },
  collision: "heavy",

  knockback: 0.02,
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
    e.vx = lerp(e.vx, nx * sp, STEER * 0.6);
    e.vy = lerp(e.vy, ny * sp, STEER * 0.6);
    e.rot += 0.5 * edt;
  },
};
