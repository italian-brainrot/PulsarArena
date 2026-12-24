// Enemy definitions own their stats, sprite shape, wave metadata, and optional hooks.
import drone from "./drone.js";
import swarmling from "./swarmling.js";
import spark from "./spark.js";
import mote from "./mote.js";
import weaver from "./weaver.js";
import dart from "./dart.js";
import splitter from "./splitter.js";
import mini from "./mini.js";
import kamikaze from "./kamikaze.js";
import bulwark from "./bulwark.js";
import turret from "./turret.js";
import shield from "./shield.js";
import orbiter from "./orbiter.js";
import phaser from "./phaser.js";
import sniper from "./sniper.js";
import spinner from "./spinner.js";
import mortar from "./mortar.js";
import leech from "./leech.js";
import brood from "./brood.js";
import juggernaut from "./juggernaut.js";
import hydraling from "./hydraling.js";
import boss from "./boss.js";
import hydra from "./hydra.js";
import titan from "./titan.js";

export const ENEMY_LIST = [
  drone,
  swarmling,
  spark,
  mote,
  weaver,
  dart,
  splitter,
  mini,
  kamikaze,
  bulwark,
  turret,
  shield,
  orbiter,
  phaser,
  sniper,
  spinner,
  mortar,
  leech,
  brood,
  juggernaut,
  hydraling,
  boss,
  hydra,
  titan,
];

export const ETYPES = Object.fromEntries(
  ENEMY_LIST.map((definition) => [definition.id, definition]),
);

export const ENEMY_UNLOCKS = Object.fromEntries(
  ENEMY_LIST.filter((definition) => definition.wave.spawnable !== false).map(
    (definition) => [definition.id, definition.wave.unlock],
  ),
);

export const WAVE_TYPE_WEIGHTS = Object.fromEntries(
  ENEMY_LIST.filter((definition) => definition.wave.spawnable !== false).map(
    (definition) => [definition.id, definition.wave.weight],
  ),
);

export const WAVE_TYPE_COST = Object.fromEntries(
  ENEMY_LIST.filter((definition) => definition.wave.spawnable !== false).map(
    (definition) => [definition.id, definition.wave.cost],
  ),
);

export const BOSS_LIST = ENEMY_LIST.filter(
  (definition) => definition.boss,
).sort((a, b) => a.boss.order - b.boss.order);

export const BOSS_NAMES = Object.fromEntries(
  BOSS_LIST.map((definition) => [definition.id, definition.boss.name]),
);
