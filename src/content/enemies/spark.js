import { C } from "../../palette.js";
import { lerp } from "../../utils.js";

// A fragile, fast enemy used to make the opening waves move quickly. The
// director only turns its cluster spawning on after the fourth boss.
export default {
  id: "spark",
  shape: "spark",
  r: 5.5,
  hp: 1,
  speed: 205,
  score: 6,
  color: C.cyan,
  oneShot: true,
  cluster: true,
  clusterAfter: 21,
  clusterSize: 4,
  wave: { unlock: 1, weight: 6, cost: 1, focuses: ["swarm"] },

  drawShape(g, r) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      const radius = i % 2 === 0 ? r * 1.25 : r * 0.45;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  },

  update(e, edt, g, f) {
    const wobble = Math.sin(e.t * 7 + e.phase) * 0.65;
    e.vx = lerp(e.vx, (f.nx - f.ny * wobble) * f.sp, f.steer * 1.5);
    e.vy = lerp(e.vy, (f.ny + f.nx * wobble) * f.sp, f.steer * 1.5);
    e.rot = Math.atan2(e.vy, e.vx);
  },
};
