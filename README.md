# Pulsar Arena

Pulsar Arena is a standalone canvas game. The editable source is in `src/`; `PulsarArena.html` is a generated, self-contained build that can be opened directly in a browser.

## Develop and build

```sh
npm install
npm run dev       # rebuild on source changes and serve http://localhost:8080
npm run build     # regenerate the standalone PulsarArena.html
npm test          # content, wave, anomaly, and combat tests
npm run check     # build + tests
```

Do not edit the inline JavaScript in the generated HTML. Edit `src/index.html` for the page shell/styles and `src/**/*.js` for game code, then run `npm run build`.

## Source layout

```text
src/
  index.html                 HTML, CSS, and the bundle placeholder
  main.js                    browser entry point
  game.js                    engine orchestration and shared runtime state
  utils.js                   math/random/color helpers
  palette.js                 shared colors
  content/
    enemies/                 one module per enemy + registry
    upgrades/                one module per upgrade + registry
    anomalies/
      pacts/                 permanent risk/reward effects
      weapons/               stackable protocols and shot-profile hooks
      boons/                 immediate effects
    pickups/                 gold-cache definitions
    waves.js                 registry-driven wave composition
    progression.js           eased early-game enemy and boss scaling
    icons.js                 card icon SVG strings
```

The engine is the composition root; ordinary content does not need to be added to `game.js`. Registries are explicit imports so the browser bundle remains deterministic and tests can validate every registered definition without a DOM.

## Progression curve

Early-game scaling uses smoothstep interpolation rather than abrupt multipliers. Enemy threat budget is 1/4 of the original curve on wave 1, 1/2 on wave 10 (the second boss), and back to the original curve on wave 20 (the fourth boss). Boss health follows the same checkpoints by boss number: 1/4 at boss 1, 1/2 at boss 2, and full health at boss 4. Later waves and bosses use the original values, and difficulty modifiers still compose with these multipliers. Edit `src/content/progression.js` to tune the curve.

The wave director opens with Spark and Mote, two fragile enemies whose health remains at one for the whole run. Wave 1 contains only those enemies. Their share then eases down to 15% by the fourth boss while normal enemies become the majority; they remain in ordinary and boss support waves for variety. After wave 20, their cluster metadata lets them arrive in four-enemy swarms, with larger fragile shares in swarm-themed waves. The opening also uses faster starting fire and larger early spawn bursts to reduce downtime.

## Add an enemy

1. Copy `src/content/enemies/template.js` to `src/content/enemies/your-enemy.js`.
2. Change its `id`, stats, color, shape, and `wave` metadata.
3. Add the import and the definition to `ENEMY_LIST` in `src/content/enemies/index.js`.
4. Run `npm run check` and `npm run build`.

A spawnable enemy needs:

```js
wave: {
  unlock: 8,       // first wave it can appear in
  weight: 4,       // relative wave-director weight
  cost: 3,         // approximate threat-budget units
  focuses: ['ranged'] // ids from content/waves.js
}
```

Those fields automatically feed `ENEMY_UNLOCKS`, wave weights/costs, and focus pools. Use `wave: { spawnable: false }` for minions or boss adds that should only be created by another enemy. A boss can additionally define `boss: { name: 'BOSS NAME', order: 4 }` and `collision: 'heavy'`.

Set `oneShot: true` on a fragile enemy to keep its health at one regardless of wave scaling or elite rolls. For delayed swarm behavior, use `cluster: true`, `clusterAfter: 21`, and a positive `clusterSize`; before that wave it spawns normally, and afterwards each director entry becomes that many enemies. Cluster size and cost are shared by the wave director and engine.

Enemy modules may include:

- `update(e, dt, context, frame)` for AI. Omit it to use the default chase behavior.
- `onKill(e, api, depth, noSplit)` for death effects or child spawns.
- `drawShape(g, r, color)` and `decorate(g, r, color)` for custom sprite art.
- Metadata such as `cluster`, `shielded`, `telegraph`, `laser`, `muzzle`, `flicker`, `blink`, `bounce`, and `knockback` for the corresponding shared engine behaviors.

The `frame` argument contains `steer`, `px`, `py`, `dx`, `dy`, `d`, `nx`, `ny`, `sp`, and `sm`. The enemy `context` contains the current `P`, `W`, `H`, `wave`, `diff`, `bossIdx`, entity arrays, and services such as `fireEbullet`, `makeEnemy`, `spawnPart`, `ring`, `burst`, `spawnPositions`, `showBanner`, `grid`, and `S`.

## Add an upgrade

1. Copy `src/content/upgrades/template.js` to a new file.
2. Set its `id`, card text, color, and an icon key from `src/content/icons.js`.
3. Implement `apply(player)`; for example, `player.dmg += 1`.
4. Add the import and list entry in `src/content/upgrades/index.js`.
5. Run `npm run check` and `npm run build`.

Upgrades are uncapped by default. The registry maps the icon key to its SVG and preserves each module's `apply` function.

## Add anomalies, protocols, boons, and pickups

Use the examples in:

- `src/content/anomalies/template.js` for pacts, weapon protocols, and boons.
- `src/content/pickups/template.js` for gold caches.

Add the definition to the appropriate folder's `index.js` registry. Pacts and boons implement `apply(api)`; a boon may also provide `displayBuff(api)` for dynamic card text while keeping `buff` as its stable record description. Weapon protocols implement `applyProfile(profile, count, player)` and may implement `onAccept(api)`; their profile hooks compose with other protocols, so shooting code does not need a new conditional. Pickups implement `apply(api)`.

The shared content API includes `player`, `enemies`, `pending`, `wave`, `diff`, `stacks`, `W`, `H`, `addScore`, `showPopup`, `syncLives`, `syncBombs`, `installUpgrade`, `setHelixRotation`, `boostEnemies`, `makeEnemy`, and `explodeKam`. Content should use this API rather than importing or mutating engine variables directly.

## Validation

`tests/content.test.js` checks unique IDs, required fields, registry/metadata consistency, valid focus links, and representative hooks. The other tests cover wave composition, protocol stacking, anomaly rolling/acceptance, and bullet interactions. Keep those tests green when adding content.
