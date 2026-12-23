export default {
  code: "FRZ",
  name: "FRENZY",
  buff: "×1.5 fire rate · ×1.3 move speed",
  pen: "Enemies ×1.25 speed — permanently",
  flavor: "The swarm signs the pact too.",
  apply({ player, boostEnemies }) {
    player.fireRate *= 1.5;
    player.speed *= 1.3;
    boostEnemies(1.25);
  },
};
