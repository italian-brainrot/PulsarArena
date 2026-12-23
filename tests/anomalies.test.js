import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { getShotProfile, rollAnomaly } from "../src/content/anomalies/index.js";
import { ETYPES } from "../src/content/enemies/index.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const gameSource = fs.readFileSync(path.join(root, "src/game.js"), "utf8");

function section(startMarker, endMarker) {
  const start = gameSource.indexOf(startMarker);
  const end = gameSource.indexOf(endMarker, start);
  assert.ok(
    start >= 0 && end > start,
    `source markers must exist: ${startMarker}`,
  );
  return gameSource.slice(start, end);
}

const acceptSource = section(
  "function acceptAnomaly()",
  "function declineAnomaly()",
);
const bulletSource = section(
  "function detonateFlak(",
  "function updateEbullets(",
);

function load(source, context = {}) {
  const ctx = vm.createContext(context);
  vm.runInContext(source, ctx, { filename: "src/game.js:anomaly-test" });
  return ctx;
}

function close(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) < 1e-10,
    `expected ${actual} to equal ${expected}`,
  );
}

test("mixed weapon protocols contribute to one combined shot profile", () => {
  const p = getShotProfile(
    { rail: 1, scat: 1, hlx: 1, bmg: 1, flak: 1 },
    { bullets: 1, pierce: 2 },
  );
  close(p.rateMul, 0.35 * 0.85 * 1.7 * 0.9 * 0.9);
  close(p.dmgMul, 6 * 0.45 * 0.8 * 1.1);
  close(p.spdMul, 1.6);
  close(p.lifeMul, 1.4 * 0.42);
  close(p.sizeMul, 1.8 * 0.85);
  close(p.spread, 0.12 * (0.07 / 0.12) * (0.14 / 0.12) + 0.43);
  assert.equal(p.n, 9, "the scatter wall is added to the base projectiles");
  assert.equal(
    p.pierce,
    Infinity,
    "rail pierce remains active with every other protocol",
  );
  assert.equal(p.flags.boom, true);
  assert.equal(p.flags.flak, 1);
});

test("duplicate protocols increase their effects instead of replacing them", () => {
  const player = { bullets: 1, pierce: 1 };
  const one = getShotProfile({ scat: 1, hlx: 1, bmg: 1, flak: 1 }, player);
  const two = getShotProfile({ scat: 2, hlx: 2, bmg: 2, flak: 2 }, player);
  assert.equal(two.n, 17, "each scatter stack adds another pellet wall");
  assert.equal(two.pierce, 5, "each boomerang stack adds two pierce");
  assert.equal(
    two.flags.flak,
    2,
    "each flak stack remains represented on the bullet",
  );
  assert.ok(
    two.spread > one.spread,
    "scatter spread adds instead of replacing other spread effects",
  );
  close(two.dmgMul, one.dmgMul * (0.45 * 0.8 * 1.1));
  close(two.rateMul, one.rateMul * (0.85 * 1.7 * 0.9 * 0.9));
});

test("anomaly rolls can offer the protocol already installed", () => {
  const random = () => 0.55;
  const first = rollAnomaly(random);
  const second = rollAnomaly(random);
  assert.equal(first.type, "WEAPON");
  assert.equal(second.type, "WEAPON");
  assert.equal(
    first.def.id,
    second.def.id,
    "the same eligible protocol can be offered again",
  );
});

test("weapon protocols are four times rarer while pact rarity is unchanged", () => {
  assert.equal(
    rollAnomaly(() => 0.499).type,
    "PACT",
    "stat pacts retain their 50% chance",
  );
  assert.equal(rollAnomaly(() => 0.5).type, "WEAPON");
  assert.equal(
    rollAnomaly(() => 0.579).type,
    "WEAPON",
    "protocols now occupy an 8% chance",
  );
  assert.equal(rollAnomaly(() => 0.58).type, "BOON");
});

test("accepting protocols accumulates stacks and HUD records", () => {
  const context = {
    state: "anomaly",
    curAnom: null,
    weaponStacks: {},
    muts: [],
    P: { aim: 0 },
    helixRot: 0,
    anomaliesTaken: 0,
    S: { pact() {} },
    el: { anomaly: {} },
    hide() {},
    syncLives() {},
    syncBombs() {},
    syncMuts() {},
    openUpgrades() {},
    makeContentApi() {
      return {
        player: context.P,
        stacks: context.weaponStacks,
        setHelixRotation(value) {
          context.helixRot = value;
        },
      };
    },
  };
  context.setState = (s) => {
    context.state = s;
  };
  load(acceptSource + "\nthis.accept=acceptAnomaly;", context);
  const rail = {
    code: "RAIL",
    id: "rail",
    name: "RAILGUN PROTOCOL",
    buff: "rail buff",
    pen: "rail cost",
  };
  const scat = {
    code: "SCAT",
    id: "scat",
    name: "SCATTERGUN PROTOCOL",
    buff: "scat buff",
    pen: "scat cost",
  };
  function accept(def) {
    context.curAnom = { type: "WEAPON", def };
    context.state = "anomaly";
    context.accept();
  }
  accept(rail);
  accept(rail);
  accept(scat);
  assert.equal(context.weaponStacks.rail, 2);
  assert.equal(context.weaponStacks.scat, 1);
  assert.equal(
    context.muts.length,
    2,
    "duplicate protocols share one HUD record",
  );
  assert.equal(context.muts[0].count, 2);
  assert.equal(context.muts[1].count, 1);
  assert.equal(context.anomaliesTaken, 3);
  assert.equal(
    context.P.weapon,
    undefined,
    "accepting a protocol must not overwrite a weapon",
  );
});

test("an impact blast is not repeated when a bullet ends", () => {
  const calls = [];
  const bullet = { flak: 2, flakDone: true, x: 10, y: 20, dmg: 4, dead: false };
  const context = load(bulletSource + "\nthis.kill=killBullet;", {
    bullets: [bullet],
    bpool: [],
    fxb: 220,
    state: "playing",
    detonate(...args) {
      calls.push(args);
    },
  });
  context.kill(0, bullet);
  assert.equal(calls.length, 0);
});

test("each FLAK stack produces its own blast when a bullet ends", () => {
  const calls = [];
  const bullet = { flak: 2, x: 10, y: 20, dmg: 4, dead: false };
  const context = load(bulletSource + "\nthis.kill=killBullet;", {
    bullets: [bullet],
    bpool: [],
    fxb: 220,
    state: "playing",
    detonate(...args) {
      calls.push(args);
    },
  });
  context.kill(0, bullet);
  assert.equal(calls.length, 2);
  assert.equal(bullet.dead, true);
  assert.equal(context.bullets.length, 0);
});

function runBulletUpdate({ pierce = 0, boom = false, t = 0 } = {}) {
  const calls = [];
  const bullet = {
    x: 50,
    y: 50,
    vx: 0,
    vy: 0,
    a: 0,
    spd: 0,
    dmg: 6,
    crit: false,
    pierce,
    pierceMax: pierce,
    size: 1,
    life: 10,
    maxLife: 10,
    t,
    hit: {},
    hasHit: false,
    drone: false,
    boom,
    ret: false,
    flak: 1,
    flakDone: false,
    ric: 0,
    hom: 0,
    child: false,
    dead: false,
  };
  const enemy = {
    id: 1,
    x: 50,
    y: 50,
    r: 10,
    dead: false,
    spawnT: 0,
    type: "drone",
  };
  const context = {
    bullets: [bullet],
    bpool: [],
    P: { x: 500, y: 500, frost: 0, splitshot: 0 },
    ETYPES,
    EH: {
      near(x, y, r, cb) {
        cb(enemy);
      },
    },
    hitEnemy() {},
    detonate() {
      calls.push(1);
      context.fxb--;
    },
    fxb: 220,
    state: "playing",
    W: 800,
    H: 600,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    angDiff: (a, b) => a - b,
    burst() {},
    S: { hit() {} },
    C: { ice: "#fff" },
    breakEnemyShield() {},
    newBullet() {
      throw new Error("unexpected child bullet");
    },
    hits: 0,
    Math,
  };
  load(bulletSource + "\nthis.update=updateBullets;", context);
  context.update(0.016);
  return { context, bullet, calls };
}

test("FLAK composes with Rail pierce and Boomerang return", () => {
  const rail = runBulletUpdate({ pierce: Infinity });
  assert.equal(
    rail.context.bullets.length,
    1,
    "FLAK must not cancel Rail pierce",
  );
  assert.equal(rail.calls.length, 1);
  assert.equal(rail.bullet.pierce, Infinity);

  const boomerang = runBulletUpdate({ pierce: 0, boom: true, t: 0.3 });
  assert.equal(
    boomerang.context.bullets.length,
    1,
    "FLAK must not cancel the return leg",
  );
  assert.equal(boomerang.bullet.ret, true);
  assert.equal(boomerang.calls.length, 1);
});
