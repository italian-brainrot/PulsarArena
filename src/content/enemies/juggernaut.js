import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "juggernaut",
  shape: "juggernaut",
  r: 26,
  hp: 16,
  speed: 60,
  score: 150,
  color: C.red,
  wave: { unlock: 14, weight: 2, cost: 18, focuses: ["armor"] },
  collision: "heavy",
  bounce: true,

  knockback: 0.02,
  telegraph: "juggernaut",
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
      e.rot += angDiff(Math.atan2(dy, dx), e.rot) * Math.min(1, edt * 4);
      e.vx *= Math.exp(-3 * edt);
      e.vy *= Math.exp(-3 * edt);
      if (e.st <= 0) {
        e.ds = "dash";
        e.st = 0.9;
        e.bounces = 1;
        e.vx = Math.cos(e.rot) * 540 * diff.speed * sm;
        e.vy = Math.sin(e.rot) * 540 * diff.speed * sm;
        S.tick();
      }
    } else if (e.ds === "dash") {
      e.trailT -= edt;
      if (e.trailT <= 0) {
        e.trailT = 0.04;
        spawnPart(
          e.x,
          e.y,
          rand(-30, 30),
          rand(-30, 30),
          0.35,
          2.6,
          C.red,
          true,
        );
      }
      if (e.st <= 0) {
        e.ds = "rest";
        e.st = 0.5;
      }
    } else {
      e.vx *= Math.exp(-3 * edt);
      e.vy *= Math.exp(-3 * edt);
      if (e.st <= 0) {
        e.ds = "aim";
        e.st = 0.8;
      }
    }
  },
};
