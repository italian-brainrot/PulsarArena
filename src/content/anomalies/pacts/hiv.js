export default {
  code: "HIV",
  name: "HIVE MIND",
  buff: "+3 wingman drones",
  pen: "×0.65 bullet damage",
  flavor: "You are no longer alone. You are weaker.",
  apply({ player }) {
    player.drones += 3;
    player.dmg *= 0.65;
  },
};
