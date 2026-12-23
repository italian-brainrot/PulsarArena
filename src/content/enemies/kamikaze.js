import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "kamikaze",
  shape: "kamikaze",
  r: 9,
  hp: 2,
  speed: 200,
  score: 30,
  color: C.orange,
  wave: { unlock: 4, weight: 4, cost: 2, focuses: ["hunters"] },
  collision: "kamikaze",

  onKill(e, g, depth) {
    g.explodeKam(e, depth);
  },

  blink: true,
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
    e.rot =
      e.type === "drone" || e.type === "kamikaze" || e.type === "leech"
        ? Math.atan2(e.vy, e.vx)
        : e.rot + (e.type === "mini" ? 4 : 1.2) * edt;
    if (e.type === "hydraling") {
      e.atkT -= edt;
      if (e.atkT <= 0) {
        for (let k = 0; k < 6; k++)
          fireEbullet(e.x, e.y, e.rot + (k * TAU) / 6, 140);
        e.atkT = 2.2;
        ring(e.x, e.y, C.violet, e.r, 380, 0.35, 2);
      }
    }
  },
};
