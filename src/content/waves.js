import { pick, shuffle } from "../utils.js";
import { enemyBudgetMultiplier } from "./progression.js";
import {
  ETYPES,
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

const EARLY_GAME_END = 20;
const LATE_WEAK_SHARE = 0.18;
const LATE_SWARM_WEAK_SHARE = 0.4;

// One-shot enemies are a director concept as well as a combat stat. Keeping
// this list derived from the registry means new fragile enemies automatically
// participate in the opening mixture and later swarm support.
export const WEAK_ENEMY_IDS = ENEMY_LIST.filter(
  (definition) => definition.oneShot && definition.wave.spawnable !== false,
).map((definition) => definition.id);
const WEAK_ENEMY_SET = new Set(WEAK_ENEMY_IDS);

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

// Cluster size is shared by the director and the engine. Before clusterAfter,
// an enemy spawns as a single unit; afterwards each queue entry becomes a
// small swarm and its threat cost includes the whole cluster.
export function clusterSize(type, n) {
  const definition = ETYPES[type];
  if (!definition?.cluster) return 1;
  if (definition.clusterAfter && n < definition.clusterAfter) return 1;
  if (definition.clusterSize) return definition.clusterSize;
  return 5 + Math.min(7, Math.floor(n / 2));
}

export function waveUnitCost(type, n) {
  const size = clusterSize(type, n);
  return size > 1 ? size : WAVE_TYPE_COST[type] || 1;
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

// The opening is 100% fragile enemies. The fragile share then eases down to
// 15% by the fourth boss, while the normal enemies become the majority. The
// floor is intentional: the new enemies never disappear from the game.
export function weakEnemyShare(n) {
  if (n <= 1) return 1;
  if (n >= EARLY_GAME_END) return 0.15;
  const t = (n - 1) / (EARLY_GAME_END - 1);
  const eased = t * t * (3 - 2 * t);
  return 1 - 0.85 * eased;
}

function weightsFor(types, weakShare, focused, n) {
  const baseWeight = (type) => (focused ? 1 : WAVE_TYPE_WEIGHTS[type] || 1);
  if (weakShare === null) {
    return types.map((type) => [type, baseWeight(type)]);
  }

  const weakTotal = types
    .filter((type) => WEAK_ENEMY_SET.has(type))
    .reduce((sum, type) => sum + baseWeight(type), 0);
  const normalTypes = types.filter((type) => !WEAK_ENEMY_SET.has(type));
  const normalTotal = normalTypes.reduce(
    (sum, type) => sum + baseWeight(type),
    0,
  );
  const averageClusterSize = (group, total) =>
    total > 0
      ? group.reduce(
          (sum, type) => sum + baseWeight(type) * clusterSize(type, n),
          0,
        ) / total
      : 1;
  const weakAverage = averageClusterSize(
    types.filter((type) => WEAK_ENEMY_SET.has(type)),
    weakTotal,
  );
  const normalAverage = averageClusterSize(normalTypes, normalTotal);

  // Convert the desired on-screen fragile share into queue-entry weights.
  // A clustered normal enemy must not quietly overwhelm the mix merely because
  // it occupies one queue entry.
  let weakSelectionShare = weakShare;
  if (weakTotal > 0 && normalTotal > 0) {
    weakSelectionShare =
      (normalAverage * weakShare) /
      (weakAverage * (1 - weakShare) + normalAverage * weakShare);
  }

  return types.map((type) => {
    const weak = WEAK_ENEMY_SET.has(type);
    const total = weak ? weakTotal : normalTotal;
    const share = weak ? weakSelectionShare : 1 - weakSelectionShare;
    return [type, total > 0 ? (share * baseWeight(type)) / total : 0];
  });
}

function mixWeakSupport(types, n, focused, theme) {
  const normalTypes = types.filter((type) => !WEAK_ENEMY_SET.has(type));
  if (n < EARLY_GAME_END) {
    const weakTypes = focused
      ? types.filter((type) => WEAK_ENEMY_SET.has(type))
      : WEAK_ENEMY_IDS;
    return {
      types: [...weakTypes, ...normalTypes],
      weakShare: weakEnemyShare(n),
    };
  }

  // Keep a reliable support presence in ordinary later waves. Swarm-themed
  // waves get a larger fragile share so the new enemies can become actual
  // swarms instead of disappearing after their introductory role.
  if (!focused) {
    return {
      types: [...WEAK_ENEMY_IDS, ...normalTypes],
      weakShare: theme.id === "swarm" ? LATE_SWARM_WEAK_SHARE : LATE_WEAK_SHARE,
    };
  }

  return { types, weakShare: null };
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
    costed ? waveUnitCost(type, n) : clusterSize(type, n);
  const add = (type) => {
    q.push(type);
    units += unitCost(type);
  };
  // Seed requested types so focused waves contain their promised enemies.
  // Early-game callers can seed only a subset to preserve the mix curve.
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
    // Bosses retain their normal support pool, but fragile enemies join the
    // same transition curve instead of disappearing on boss waves.
    const types = ["drone", "swarmling", "weaver", ...WEAK_ENEMY_IDS];
    const W2 = weightsFor(types, weakEnemyShare(n), false, n);
    director.focus = "BOSS ESCORT";
    director.focused = false;
    director.theme = null;
    director.types = types.slice();
    return shuffle(
      buildWaveQueue(
        W2,
        Math.round(target * 0.4),
        n,
        WEAK_ENEMY_IDS,
        false,
        random,
      ),
      random,
    );
  }

  // Wave one is a deliberate tutorial-like burst: only the new one-shot
  // enemies, with no normal enemy able to slow the opening down.
  if (n === 1) {
    const types = WEAK_ENEMY_IDS.slice();
    director.previousFocus = "swarm";
    director.wavesSinceFocused = 1;
    director.focus = "WEAK SIGNALS";
    director.focused = false;
    director.theme = "swarm";
    director.types = types.slice();
    return shuffle(
      buildWaveQueue(
        types.map((type) => [type, 1]),
        target,
        n,
        types,
        true,
        random,
      ),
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

  const early = n < EARLY_GAME_END;
  let types = focusTypes(theme, n);
  if (early) {
    // Keep the opening readable: at most two normal types, and no clustered
    // normal enemy yet. Otherwise seeding a Swarmling can undo the intended
    // fragile-only opening before the weighted mix even gets a chance.
    let pool = types.filter(
      (type) => !WEAK_ENEMY_SET.has(type) && clusterSize(type, n) === 1,
    );
    if (!pool.length) {
      pool = types.filter((type) => !WEAK_ENEMY_SET.has(type));
    }
    if (focused) {
      // Focused waves retain their one-or-two-type contract: one normal
      // enemy plus one fragile support type during the transition.
      const normal = shuffle(pool.slice(), random).slice(0, 1);
      const weak = shuffle(WEAK_ENEMY_IDS.slice(), random).slice(0, 1);
      types = [...weak, ...normal];
    } else {
      types = shuffle(pool.slice(), random).slice(0, 2);
    }
  } else if (focused) {
    const count = Math.min(types.length, random() < 0.5 ? 1 : 2);
    types = shuffle(types.slice(), random).slice(0, count);
  } else if (random() < 0.28) {
    // A rare wildcard keeps themed waves from becoming perfectly repetitive.
    // Fragile support is added separately below.
    const extras = Object.keys(ENEMY_UNLOCKS).filter(
      (type) =>
        ENEMY_UNLOCKS[type] <= n &&
        !WEAK_ENEMY_SET.has(type) &&
        !types.includes(type),
    );
    if (extras.length) types.push(pick(extras, random));
  }

  const mix = mixWeakSupport(types, n, focused, theme);
  types = mix.types;
  const W2 = weightsFor(types, mix.weakShare, focused, n);
  const seedTypes =
    early && !focused
      ? [
          ...WEAK_ENEMY_IDS,
          ...types.filter((type) => !WEAK_ENEMY_SET.has(type)).slice(0, 1),
        ]
      : types;
  director.focus = focused
    ? types.map((type) => type.toUpperCase()).join(" + ")
    : theme.name;
  director.focused = focused;
  director.types = types.slice();
  return shuffle(
    buildWaveQueue(W2, target, n, seedTypes, true, random),
    random,
  );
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
