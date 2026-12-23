import { pick } from "../../../utils.js";
import { UPG } from "../../upgrades/index.js";

export default {
  code: "ARS",
  name: "ARSENAL DROP",
  buff: "Two random offensive modules, installed free",
  flavor: "Unmarked crate. Do not ask.",
  apply({ installUpgrade }) {
    const offensive = UPG.filter((upgrade) =>
      ["rate", "dmg", "multi", "crit", "bspd"].includes(upgrade.id),
    );
    for (let i = 0; i < 2; i++) installUpgrade(pick(offensive));
  },
};
