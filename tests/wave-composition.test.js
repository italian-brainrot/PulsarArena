import test from "node:test";
import assert from "node:assert/strict";
import {
  composeWave,
  createWaveDirector,
  clusterSize,
  weakEnemyShare,
  WEAK_ENEMY_IDS,
} from "../src/content/waves.js";
import { ENEMY_UNLOCKS, ETYPES } from "../src/content/enemies/index.js";

function makeDirector(seed = 1) {
  let state = seed >>> 0;
  let random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const director = createWaveDirector();
  return {
    composeWave(n) {
      return composeWave(n, { budget: 1 }, director, random);
    },
    director,
    unlocks: ENEMY_UNLOCKS,
    setRandom(fn) {
      random = fn;
    },
  };
}

test("director waves only contain enemies unlocked at that wave", () => {
  const d = makeDirector(7);
  for (let n = 1; n <= 35; n++) {
    const queue = d.composeWave(n);
    assert.ok(queue.length > 0, `wave ${n} should have a spawn queue`);
    const allowed = new Set(
      n % 5 === 0
        ? ["drone", "swarmling", "weaver", ...WEAK_ENEMY_IDS]
        : Object.entries(d.unlocks)
            .filter(([, unlock]) => unlock <= n)
            .map(([type]) => type),
    );
    for (const type of queue) {
      assert.ok(
        allowed.has(type),
        `wave ${n} contained locked or invalid enemy ${type}`,
      );
    }
  }
});

test("focused waves contain one or two types and include both selected types", () => {
  const d = makeDirector(19);
  let focused = 0,
    single = 0,
    duo = 0,
    n = 1;
  while (focused < 30) {
    if (n % 5 !== 0) {
      const queue = d.composeWave(n);
      if (d.director.focused) {
        focused++;
        const types = new Set(queue);
        assert.ok(
          types.size >= 1 && types.size <= 2,
          `focused wave ${n} had ${types.size} types`,
        );
        assert.equal(
          types.size,
          d.director.types.length,
          `wave ${n} omitted a selected type`,
        );
        if (types.size === 1) single++;
        else duo++;
      }
    }
    n++;
  }
  assert.ok(single > 0, "focused waves should include single-type waves");
  assert.ok(duo > 0, "focused waves should include two-type waves");
});

test("focused-wave pity guarantees a focused wave every six non-boss waves", () => {
  const d = makeDirector(1);
  d.setRandom(() => 0.99); // Disable random focused waves and wildcard additions.
  let normal = 0;
  const focusedAt = [];
  for (let n = 20; normal < 12; n++) {
    d.composeWave(n);
    if (n % 5 === 0) continue;
    normal++;
    if (d.director.focused) focusedAt.push(normal);
  }
  assert.deepEqual(focusedAt, [6, 12]);
});

test("the opening wave contains only the new one-shot enemies", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const d = makeDirector(seed);
    const queue = d.composeWave(1);
    assert.ok(queue.length > 0);
    assert.ok(queue.every((type) => WEAK_ENEMY_IDS.includes(type)));
    assert.deepEqual(
      [...new Set(queue)].sort(),
      [...WEAK_ENEMY_IDS].sort(),
      "both fragile enemy types should be introduced",
    );
  }
});

test("the fragile share eases toward normal enemies by the fourth boss", () => {
  let previous = 1;
  for (let n = 1; n <= 20; n++) {
    const share = weakEnemyShare(n);
    assert.ok(share <= previous, `fragile share increased at wave ${n}`);
    previous = share;
  }
  assert.equal(weakEnemyShare(1), 1);
  assert.equal(weakEnemyShare(20), 0.15);

  for (let seed = 1; seed <= 20; seed++) {
    const d = makeDirector(seed);
    const queue = d.composeWave(19);
    const weak = queue.filter((type) => ETYPES[type].oneShot).length;
    assert.ok(weak > 0, "fragile enemies should remain for variety");
    assert.ok(
      queue.length - weak > weak,
      `wave 19 should be mostly normal enemies (seed ${seed})`,
    );
  }
});

test("boss escorts keep fragile support while normal enemies take over", () => {
  for (const n of [5, 10, 15, 20]) {
    const d = makeDirector(11);
    const queue = d.composeWave(n);
    assert.ok(
      queue.some((type) => WEAK_ENEMY_IDS.includes(type)),
      `boss wave ${n} should retain fragile support`,
    );
  }

  const d = makeDirector(11);
  const queue = d.composeWave(20);
  let weak = 0;
  let normal = 0;
  for (const type of queue) {
    const count = clusterSize(type, 20);
    if (ETYPES[type].oneShot) weak += count;
    else normal += count;
  }
  assert.ok(normal > weak, "the fourth boss escort should be mostly normal");
});

test("later waves retain fragile enemies as actual swarm clusters", () => {
  const d = makeDirector(1);
  d.setRandom(() => 0.99); // Force an ordinary, non-focused later wave.
  const queue = d.composeWave(21);
  const fragile = queue.filter((type) => ETYPES[type].oneShot);
  assert.ok(fragile.length > 0);
  for (const type of fragile) {
    assert.ok(clusterSize(type, 20) === 1);
    assert.ok(clusterSize(type, 21) > 1);
  }
});

test("consecutive normal waves do not repeat the same theme", () => {
  const d = makeDirector(99);
  let previous = null;
  for (let n = 20; n < 50; n++) {
    d.composeWave(n);
    if (n % 5 === 0) continue;
    const theme = d.director.theme;
    if (previous !== null)
      assert.notEqual(theme, previous, `wave ${n} repeated ${theme}`);
    previous = theme;
  }
});
