import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "shield",
  shape: "shield",
  r: 11,
  hp: 4,
  shieldHp: 60,
  speed: 105,
  score: 40,
  color: C.blue,
  wave: { unlock: 6, weight: 4, cost: 12, focuses: ["armor"] },

  shielded: true,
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
    e.rot += angDiff(Math.atan2(dy, dx), e.rot) * Math.min(1, edt * 4);
  },
};
