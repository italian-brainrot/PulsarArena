import { pick, shuffle } from "../utils.js";
import { enemyBudgetMultiplier } from "./progression.js";
import {
  ENEMY_LIST,
  ENEMY_UNLOCKS,
  WAVE_TYPE_WEIGHTS,
  WAVE_TYPE_COST,
  BOSS_LIST,
  BOSS_NAMES,
} from "./enemies/index.js";

const WNAMES = [
  "FIRST CONTACT",
  "DRIFT SIGNALS",
  "SPLIT DECISION",
  "CROSSFIRE",
  "SWARM PROTOCOL",
  "IRON TIDE",
  "HUNTER PACKS",
  "RED SHIFT",
  "SATURATION",
  "EVENT HORIZON",
  "BLACK CASCADE",
  "SIGNAL STORM",
];

// The order is only a presentation/random-pool detail. New enemy definitions
// automatically join a focus through their own `wave.focuses` metadata.
const FOCUS_ORDER = {
  swarm: ["drone", "swarmling"],
  weavers: ["weaver", "orbiter", "phaser"],
  hunters: ["dart", "kamikaze", "leech"],
  splitters: ["splitter", "brood"],
  ranged: ["turret", "sniper", "mortar"],
  armor: ["bulwark", "shield", "juggernaut"],
  spinners: ["spinner", "orbiter", "phaser"],
};

export const WAVE_FOCUSES = [
  { id: "swarm", name: "SWARM" },
  { id: "weavers", name: "WEAVERS" },
  { id: "hunters", name: "HUNTERS" },
  { id: "splitters", name: "SPLITTERS" },
  { id: "ranged", name: "RANGED" },
  { id: "armor", name: "ARMOR" },
  { id: "spinners", name: "SPINNERS" },
];
export const FOCUSED_WAVE_CHANCE = 0.16;
export const FOCUSED_WAVE_PITY = 6;

export function createWaveDirector() {
  return {
    previousFocus: null,
    wavesSinceFocused: 0,
    focus: "",
    focused: false,
    theme: null,
    types: [],
  };
}

export function waveTarget(n, diff) {
  const base = 8 + 5 * n + 1.15 * n * n;
  return Math.round(base * diff.budget * enemyBudgetMultiplier(n));
}

export function waveUnitCost(type, n) {
  return type === "swarmling"
    ? 5 + Math.min(7, Math.floor(n / 2))
    : WAVE_TYPE_COST[type] || 1;
}

export function focusTypes(focus, n) {
  const available = ENEMY_LIST.filter(
    (definition) =>
      definition.wave.spawnable !== false &&
      definition.wave.unlock <= n &&
      definition.wave.focuses?.includes(focus.id),
  );
  const availableIds = new Set(available.map((definition) => definition.id));
  const preferred = FOCUS_ORDER[focus.id] || [];
  const ordered = [
    ...preferred.filter((id) => availableIds.has(id)),
    ...available
      .map((definition) => definition.id)
      .filter((id) => !preferred.includes(id)),
  ];
  return ordered;
}

function chooseWaveFocus(n, director, random) {
  const available = WAVE_FOCUSES.filter(
    (focus) => focusTypes(focus, n).length > 0,
  );
  const pool = available.filter((focus) => focus.id !== director.previousFocus);
  const focus = pick(pool.length ? pool : available, random);
  director.previousFocus = focus.id;
  return focus;
}

export function buildWaveQueue(
  W2,
  goal,
  n,
  seedTypes,
  costed = true,
  random = Math.random,
) {
  const q = [];
  let units = 0;
  let guard = 0;
  const total = W2.reduce((sum, w) => sum + w[1], 0);
  const unitCost = (type) =>
    costed
      ? waveUnitCost(type, n)
      : type === "swarmling"
        ? 5 + Math.min(7, Math.floor(n / 2))
        : 1;
  const add = (type) => {
    q.push(type);
    units += unitCost(type);
  };
  // Seed every selected type so a duo wave really contains both types.
  for (const type of seedTypes) add(type);
  while (units < goal && guard++ < Math.max(4000, goal * 4)) {
    let r = random() * total;
    let type = W2[0][0];
    for (const w of W2) {
      r -= w[1];
      if (r <= 0) {
        type = w[0];
        break;
      }
    }
    add(type);
  }
  return q;
}

export function composeWave(n, diff, director, random = Math.random) {
  const target = waveTarget(n, diff);
  const bossWave = n % 5 === 0;
  if (bossWave) {
    // Bosses keep their original support pool and unit accounting.
    const W2 = [
      ["drone", 10],
      ["swarmling", 8],
      ["weaver", 5],
    ];
    director.focus = "BOSS ESCORT";
    director.focused = false;
    director.theme = null;
    director.types = ["drone", "swarmling", "weaver"];
    return shuffle(
      buildWaveQueue(W2, Math.round(target * 0.4), n, [], false, random),
      random,
    );
  }

  const theme = chooseWaveFocus(n, director, random);
  director.theme = theme.id;
  director.wavesSinceFocused++;
  const focused =
    director.wavesSinceFocused >= FOCUSED_WAVE_PITY ||
    random() < FOCUSED_WAVE_CHANCE;
  if (focused) director.wavesSinceFocused = 0;

  let types = focusTypes(theme, n);
  if (focused) {
    const count = Math.min(types.length, random() < 0.5 ? 1 : 2);
    types = shuffle(types.slice(), random).slice(0, count);
  } else if (random() < 0.28) {
    // A rare wildcard keeps themed waves from becoming perfectly repetitive.
    const extras = Object.keys(ENEMY_UNLOCKS).filter(
      (type) => ENEMY_UNLOCKS[type] <= n && !types.includes(type),
    );
    if (extras.length) types.push(pick(extras, random));
  }

  const W2 = types.map((type) => [
    type,
    focused ? 1 : WAVE_TYPE_WEIGHTS[type] || 1,
  ]);
  director.focus = focused
    ? types.map((type) => type.toUpperCase()).join(" + ")
    : theme.name;
  director.focused = focused;
  director.types = types.slice();
  return shuffle(buildWaveQueue(W2, target, n, types, true, random), random);
}

export function bossTypeFor(n) {
  if (!BOSS_LIST.length) return "boss";
  return BOSS_LIST[(n / 5 - 1) % BOSS_LIST.length].id;
}

export function waveName(n) {
  return n % 5 === 0
    ? BOSS_NAMES[bossTypeFor(n)] + " MK." + n / 5
    : WNAMES[(n - 1) % WNAMES.length];
}

export { BOSS_NAMES };
