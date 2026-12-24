// Early-game progression is eased between explicit gameplay checkpoints. The
// enemy and boss curves have different starting checkpoints because wave 1 is
// the first normal wave, while the first boss arrives on wave 5.
const ENEMY_CURVE = [
  [1, 0.25],
  [10, 0.5],
  [20, 1],
];

const BOSS_CURVE = [
  [1, 0.25],
  [2, 0.5],
  [4, 1],
];

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function sampleCurve(value, points) {
  if (value <= points[0][0]) return points[0][1];

  for (let i = 1; i < points.length; i++) {
    const [end, endValue] = points[i];
    if (value <= end) {
      const [start, startValue] = points[i - 1];
      const t = (value - start) / (end - start);
      return startValue + (endValue - startValue) * smoothstep(t);
    }
  }

  return points[points.length - 1][1];
}

// Multiplier for the wave threat budget. It reaches the existing curve at the
// fourth boss (wave 20) and stays there for later waves.
export function enemyBudgetMultiplier(wave) {
  return sampleCurve(wave, ENEMY_CURVE);
}

// Most enemies gain health as a run progresses. One-shot enemies opt out so
// their defining behavior remains true for the entire run.
export function scaleEnemyHealth(baseHp, wave, oneShot = false) {
  return oneShot ? 1 : Math.ceil(baseHp * (1 + wave * 0.1));
}

// Multiplier for boss health, indexed by boss number rather than wave number.
export function bossHealthMultiplier(bossIndex) {
  return sampleCurve(bossIndex, BOSS_CURVE);
}

export function scaleBossHealth(baseHp, bossIndex, difficultyMultiplier = 1) {
  return Math.round(
    baseHp * bossHealthMultiplier(bossIndex) * difficultyMultiplier,
  );
}
