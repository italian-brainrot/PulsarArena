import { C } from "../../palette.js";
import { TAU, rand, clamp, lerp, angDiff } from "../../utils.js";

export default {
  id: "hydra",
  shape: "hydra",
  r: 38,
  hp: 110,
  speed: 30,
  score: 800,
  color: C.violet,
  wave: { spawnable: false },
  boss: { name: "HYDRA PRIME", order: 2 },
  collision: "heavy",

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
      let tx, ty;
      if (d > 280) {
        tx = nx;
        ty = ny;
      } else {
        tx = -ny * 0.8;
        ty = nx * 0.8;
      }
      const phase = e.hp / e.maxHp;
      const enr = phase < 0.33;
      e.vx = lerp(e.vx, tx * sp * (enr ? 1.6 : 1), STEER * 0.7);
      e.vy = lerp(e.vy, ty * sp * (enr ? 1.6 : 1), STEER * 0.7);
      e.rot += 0.45 * edt;
      if (e.type === "titan") {
        e.armRot += 1.4 * edt;
        e.atkT -= edt;
        if (e.atkT <= 0) {
          const arms = enr ? 3 : 2;
          for (let k = 0; k < arms; k++)
            fireEbullet(
              e.x,
              e.y,
              e.armRot + (k * TAU) / arms,
              135 + bossIdx * 8,
            );
          e.atkT = enr ? 0.07 : 0.1;
        }
        e.zoneT -= edt;
        if (e.zoneT <= 0) {
          if (zones.length < 30)
            zones.push({ x: px, y: py, r: 88, t: 1.3, max: 1.3, dead: false });
          e.zoneT = 3.2;
        }
      } else {
        e.atkT -= edt;
        if (e.atkT <= 0) {
          const n = e.type === "hydra" ? 8 : enr ? 14 : phase < 0.66 ? 12 : 10;
          for (let k = 0; k < n; k++)
            fireEbullet(e.x, e.y, e.rot + (k * TAU) / n, 150 + bossIdx * 12);
          ring(e.x, e.y, e.color, e.r, 420, 0.4, 3);
          grid.impulse(e.x, e.y, 220, 140);
          e.atkT = enr ? 2 : e.type === "hydra" ? 2.6 : 2.6;
          S.boom(0.5);
        }
        if (phase < 0.66) {
          e.atk2T -= edt;
          if (e.atk2T <= 0) {
            const a = Math.atan2(dy, dx),
              spreadN = e.type === "hydra" ? 5 : 3;
            for (let k = 0; k < spreadN; k++)
              fireEbullet(
                e.x,
                e.y,
                a + (k - (spreadN - 1) / 2) * 0.22,
                210 * diff.speed,
              );
            e.atk2T = 1.8;
          }
          if (e.type === "boss") {
            e.spawnMinT -= edt;
            if (e.spawnMinT <= 0 && enemies.length < 1800) {
              e.spawnMinT = 6;
              for (let k = 0; k < 2; k++) {
                const [x, y] = spawnPositions(1)[0];
                pending.push(makeEnemy("drone", x, y));
              }
            }
          }
        }
        if (e.type === "hydra") {
          if (phase < 0.66 && !e.stage1) {
            e.stage1 = true;
            for (let k = 0; k < 2; k++)
              pending.push(
                makeEnemy(
                  "hydraling",
                  clamp(e.x + rand(-70, 70), 30, W - 30),
                  clamp(e.y + rand(-70, 70), 30, H - 30),
                ),
              );
            showBanner("HYDRA SPLITS", "THE HEADS MULTIPLY", "danger");
            S.alarm();
          }
          if (phase < 0.33 && !e.stage2) {
            e.stage2 = true;
            for (let k = 0; k < 2; k++)
              pending.push(
                makeEnemy(
                  "hydraling",
                  clamp(e.x + rand(-70, 70), 30, W - 30),
                  clamp(e.y + rand(-70, 70), 30, H - 30),
                ),
              );
          }
        }
      }
    }
  },
};
