import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "dart",
  shape: "dart",
  r: 10,
  hp: 2,
  speed: 110,
  score: 25,
  color: C.amber,
  wave: { unlock: 3, weight: 6, cost: 2, focuses: ["hunters"] },

  telegraph: "dart",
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
    e.st -= edt;
    if (e.ds === "aim") {
      e.rot += angDiff(Math.atan2(dy, dx), e.rot) * Math.min(1, edt * 7);
      e.vx *= Math.exp(-4 * edt);
      e.vy *= Math.exp(-4 * edt);
      if (e.st <= 0) {
        e.ds = "dash";
        e.st = 0.5;
        e.vx = Math.cos(e.rot) * 560 * diff.speed * sm;
        e.vy = Math.sin(e.rot) * 560 * diff.speed * sm;
        e.trailT = 0;
      }
    } else if (e.ds === "dash") {
      e.trailT -= edt;
      if (e.trailT <= 0) {
        e.trailT = 0.035;
        spawnPart(
          e.x,
          e.y,
          rand(-20, 20),
          rand(-20, 20),
          0.3,
          2,
          C.amber,
          true,
        );
      }
      if (e.st <= 0) {
        e.ds = "rest";
        e.st = 0.4;
      }
    } else {
      e.vx *= Math.exp(-3 * edt);
      e.vy *= Math.exp(-3 * edt);
      if (e.st <= 0) {
        e.ds = "aim";
        e.st = 0.45;
      }
    }
  },
};
