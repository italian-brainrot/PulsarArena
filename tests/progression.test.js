import test from "node:test";
import assert from "node:assert/strict";
import {
  bossHealthMultiplier,
  enemyBudgetMultiplier,
  scaleBossHealth,
  scaleEnemyHealth,
} from "../src/content/progression.js";
import { waveTarget } from "../src/content/waves.js";

const veteran = { budget: 1 };

test("early progression hits the requested enemy and boss checkpoints", () => {
  assert.equal(enemyBudgetMultiplier(1), 0.25);
  assert.equal(enemyBudgetMultiplier(10), 0.5);
  assert.equal(enemyBudgetMultiplier(20), 1);

  assert.equal(bossHealthMultiplier(1), 0.25);
  assert.equal(bossHealthMultiplier(2), 0.5);
  assert.equal(bossHealthMultiplier(4), 1);

  assert.equal(waveTarget(1, veteran), 4);
  assert.equal(waveTarget(10, veteran), 87);
  assert.equal(waveTarget(20, veteran), 568);

  assert.equal(scaleBossHealth(130, 1), 33);
  assert.equal(scaleBossHealth(250, 2), 125);
  assert.equal(scaleBossHealth(430, 4), 430);
});

test("progression curves ease between checkpoints and then hold the current curve", () => {
  // Midpoints of each segment use smoothstep(0.5) = 0.5.
  assert.equal(enemyBudgetMultiplier(5.5), 0.375);
  assert.equal(enemyBudgetMultiplier(15), 0.75);
  assert.equal(bossHealthMultiplier(3), 0.75);

  assert.equal(enemyBudgetMultiplier(0), 0.25);
  assert.equal(enemyBudgetMultiplier(30), 1);
  assert.equal(bossHealthMultiplier(0), 0.25);
  assert.equal(bossHealthMultiplier(8), 1);

  let previousEnemy = 0;
  for (let wave = 1; wave <= 20; wave++) {
    const current = enemyBudgetMultiplier(wave);
    assert.ok(
      current >= previousEnemy,
      `enemy curve decreased at wave ${wave}`,
    );
    previousEnemy = current;
  }

  let previousBoss = 0;
  for (let boss = 1; boss <= 4; boss++) {
    const current = bossHealthMultiplier(boss);
    assert.ok(current >= previousBoss, `boss curve decreased at boss ${boss}`);
    previousBoss = current;
  }
});

test("one-shot enemies ignore the normal health scaling", () => {
  assert.equal(scaleEnemyHealth(1, 1, true), 1);
  assert.equal(scaleEnemyHealth(1, 20, true), 1);
  assert.equal(scaleEnemyHealth(1, 100, true), 1);
  assert.equal(scaleEnemyHealth(1, 20, false), 3);
});

test("difficulty multipliers compose with the early-game curve", () => {
  assert.equal(waveTarget(1, { budget: 0.7 }), 2);
  assert.equal(scaleBossHealth(130, 1, 0.8), 26);
  assert.equal(scaleBossHealth(130, 1, 1.25), 41);
});
