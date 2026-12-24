import { C } from "../../palette.js";

// A slower, straight-line counterpart to Spark. Like Spark, its one-shot
// health is deliberately immune to the normal late-game health scaling.
export default {
  id: "mote",
  shape: "mote",
  r: 4.5,
  hp: 1,
  speed: 155,
  score: 5,
  color: C.amber,
  oneShot: true,
  cluster: true,
  clusterAfter: 21,
  clusterSize: 4,
  wave: { unlock: 1, weight: 5, cost: 1, focuses: ["swarm"] },

  drawShape(g, r) {
    g.beginPath();
    g.moveTo(r * 1.3, 0);
    g.lineTo(0, r * 0.8);
    g.lineTo(-r * 1.3, 0);
    g.lineTo(0, -r * 0.8);
    g.closePath();
  },

  decorate(g, r, color) {
    g.beginPath();
    g.arc(0, 0, Math.max(1.2, r * 0.22), 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  },
};
