export default {
  code: "OVH",
  name: "OVERHAUL",
  buff: "+2 hull · +2 nova charges · +2 capacity",
  flavor: "The hangar owes you one.",
  apply({ player }) {
    player.lives += 2;
    player.bombMax += 2;
    player.bombs += 2;
  },
};
