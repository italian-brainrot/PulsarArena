import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  ENEMY_LIST,
  ETYPES,
  ENEMY_UNLOCKS,
  WAVE_TYPE_WEIGHTS,
  WAVE_TYPE_COST,
  BOSS_LIST,
} from "../src/content/enemies/index.js";
import { UPGRADE_LIST, UPG } from "../src/content/upgrades/index.js";
import { PACTS, WEAPONS, BOONS } from "../src/content/anomalies/index.js";
import {
  PICKUP_LIST,
  PICKS,
  pickPickup,
} from "../src/content/pickups/index.js";
import { WAVE_FOCUSES, focusTypes } from "../src/content/waves.js";
import drone from "../src/content/enemies/drone.js";
import splitter from "../src/content/enemies/splitter.js";
import rate from "../src/content/upgrades/rate.js";
import tri from "../src/content/pickups/tri.js";
import glassCannon from "../src/content/anomalies/pacts/glc.js";
import overhaul from "../src/content/anomalies/boons/ovh.js";
import jackpot from "../src/content/anomalies/boons/jck.js";

function assertUnique(items, label, key = (item) => item.id || item.code) {
  const ids = items.map(key);
  assert.equal(new Set(ids).size, ids.length, `${label} IDs must be unique`);
}

test("content registries have unique IDs and complete definitions", () => {
  assertUnique(ENEMY_LIST, "enemy");
  assertUnique(UPGRADE_LIST, "upgrade");
  assertUnique(PACTS, "pact", (item) => item.code);
  assertUnique(WEAPONS, "weapon", (item) => item.id);
  assertUnique(BOONS, "boon", (item) => item.code);
  assertUnique(PICKUP_LIST, "pickup");
  assertUnique(
    [...PACTS, ...WEAPONS, ...BOONS],
    "anomaly",
    (item) => item.code,
  );

  const focusIds = new Set(WAVE_FOCUSES.map((focus) => focus.id));
  for (const enemy of ENEMY_LIST) {
    assert.ok(enemy.shape, `${enemy.id} needs a sprite shape`);
    assert.ok(
      Number.isFinite(enemy.r) && enemy.r > 0,
      `${enemy.id} needs a radius`,
    );
    assert.ok(
      Number.isFinite(enemy.hp) && enemy.hp > 0,
      `${enemy.id} needs health`,
    );
    assert.ok(
      enemy.update === undefined || typeof enemy.update === "function",
      `${enemy.id} update hook must be a function when provided`,
    );
    if (enemy.wave.spawnable !== false) {
      assert.ok(
        Number.isInteger(enemy.wave.unlock) && enemy.wave.unlock > 0,
        `${enemy.id} needs an unlock wave`,
      );
      assert.ok(enemy.wave.weight > 0, `${enemy.id} needs a wave weight`);
      assert.ok(enemy.wave.cost > 0, `${enemy.id} needs a wave cost`);
      assert.ok(
        Array.isArray(enemy.wave.focuses) && enemy.wave.focuses.length > 0,
        `${enemy.id} needs at least one focus`,
      );
      for (const focus of enemy.wave.focuses)
        assert.ok(
          focusIds.has(focus),
          `${enemy.id} has unknown focus ${focus}`,
        );
    }
  }
  for (const upgrade of UPGRADE_LIST)
    assert.equal(
      typeof upgrade.apply,
      "function",
      `${upgrade.id} needs apply(player)`,
    );
  for (const upgrade of UPG)
    assert.ok(upgrade.icon, `${upgrade.id} needs a valid icon key`);
  for (const pact of PACTS)
    assert.equal(
      typeof pact.apply,
      "function",
      `${pact.code} needs apply(api)`,
    );
  for (const weapon of WEAPONS)
    assert.equal(
      typeof weapon.applyProfile,
      "function",
      `${weapon.id} needs applyProfile()`,
    );
  for (const boon of BOONS)
    assert.equal(
      typeof boon.apply,
      "function",
      `${boon.code} needs apply(api)`,
    );
  for (const pickup of PICKUP_LIST)
    assert.equal(
      typeof pickup.apply,
      "function",
      `${pickup.id} needs apply(api)`,
    );
});

test("wave metadata and derived registries stay in sync", () => {
  for (const enemy of ENEMY_LIST) {
    if (enemy.wave.spawnable === false) {
      assert.equal(ENEMY_UNLOCKS[enemy.id], undefined);
      continue;
    }
    assert.equal(ENEMY_UNLOCKS[enemy.id], enemy.wave.unlock);
    assert.equal(WAVE_TYPE_WEIGHTS[enemy.id], enemy.wave.weight);
    assert.equal(WAVE_TYPE_COST[enemy.id], enemy.wave.cost);
    for (const focus of enemy.wave.focuses) {
      const definition = WAVE_FOCUSES.find((item) => item.id === focus);
      assert.ok(
        focusTypes(definition, enemy.wave.unlock).includes(enemy.id),
        `${enemy.id} is missing from ${focus}`,
      );
    }
  }
  assert.ok(BOSS_LIST.length > 0);
  assert.deepEqual(
    BOSS_LIST.map((boss) => boss.boss.order),
    BOSS_LIST.map((boss) => boss.boss.order).sort((a, b) => a - b),
  );
  assert.equal(
    new Set(BOSS_LIST.map((boss) => boss.boss.order)).size,
    BOSS_LIST.length,
    "boss orders must be unique",
  );
  assert.equal(ETYPES.drone, drone);
  assert.equal(PICKS.tri, tri);
  assert.equal(UPG.find((upgrade) => upgrade.id === "rate").apply, rate.apply);
});

test("fragile enemies are one-shot and can become later swarms", () => {
  const fragile = ENEMY_LIST.filter((enemy) => enemy.oneShot);
  assert.ok(fragile.length >= 2);
  for (const enemy of fragile) {
    assert.equal(enemy.hp, 1, `${enemy.id} must start with one health`);
    assert.equal(enemy.wave.unlock, 1, `${enemy.id} belongs in the opening`);
    assert.ok(
      enemy.clusterAfter > 20,
      `${enemy.id} clusters in the later game`,
    );
    assert.ok(enemy.clusterSize > 1, `${enemy.id} needs a swarm size`);
  }
});

test("content hooks use the explicit context API", () => {
  const player = {
    fireRate: 8,
    dmg: 1,
    lives: 3,
    bombs: 2,
    bombMax: 3,
    triT: 0,
  };
  rate.apply(player);
  assert.ok(Math.abs(player.fireRate - 8 * 1.14) < 1e-10);
  tri.apply({ player });
  assert.equal(player.triT, 10);
  glassCannon.apply({ player });
  assert.equal(player.dmg, 3);
  assert.equal(player.lives, 2);
  overhaul.apply({ player });
  assert.equal(jackpot.buff, "A massive score payout, paid immediately");
  assert.match(
    jackpot.displayBuff({ player, wave: 2 }),
    /score, paid immediately/,
  );
  assert.equal(player.lives, 4);
  assert.equal(player.bombs, 4);
  assert.equal(player.bombMax, 5);

  const pending = [];
  const spawned = [];
  splitter.onKill(
    { x: 100, y: 100 },
    {
      W: 800,
      H: 600,
      pending,
      makeEnemy(type, x, y) {
        const enemy = { type, x, y };
        spawned.push(enemy);
        return enemy;
      },
    },
    0,
    false,
  );
  assert.equal(spawned.length, 3);
  assert.equal(pending.length, 3);
  splitter.onKill({ x: 100, y: 100 }, { pending }, 0, true);
  assert.equal(pending.length, 3, "noSplit must prevent child spawns");
});

test("enemy update hooks receive frame data without engine globals", () => {
  const enemy = { type: "drone", vx: 0, vy: 0, rot: 0 };
  drone.update(
    enemy,
    0.016,
    {},
    {
      steer: 0.1,
      px: 0,
      py: 0,
      dx: 100,
      dy: 0,
      d: 100,
      nx: 1,
      ny: 0,
      sp: 100,
      sm: 1,
    },
  );
  assert.ok(enemy.vx > 0);
  assert.equal(enemy.vy, 0);
});

test("pickup weights produce valid cache IDs", () => {
  for (const random of [0, 0.2, 0.5, 0.99, 1]) {
    assert.ok(
      PICKS[pickPickup(() => random)],
      `invalid pickup at random=${random}`,
    );
  }
});

test("authoring templates are present", async () => {
  for (const file of [
    "src/content/enemies/template.js",
    "src/content/upgrades/template.js",
    "src/content/anomalies/template.js",
    "src/content/pickups/template.js",
  ]) {
    const source = await readFile(
      new URL("../" + file, import.meta.url),
      "utf8",
    );
    assert.ok(
      source.length > 100,
      `${file} should contain an authoring example`,
    );
  }
});
