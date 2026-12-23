import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "splitter",
  shape: "splitter",
  r: 13,
  hp: 3,
  speed: 88,
  score: 30,
  color: C.violet,
  wave: { unlock: 4, weight: 5, cost: 6, focuses: ["splitters"] },

  onKill(e, g, depth, noSplit) {
    if (noSplit) return;
    for (let i = 0; i < 3; i++) {
      const m = g.makeEnemy(
        "mini",
        clamp(e.x + rand(-14, 14), 10, g.W - 10),
        clamp(e.y + rand(-14, 14), 10, g.H - 10),
      );
      m.spawnT = 0.2;
      g.pending.push(m);
    }
  },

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
