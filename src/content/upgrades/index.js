import { ICONS } from "../icons.js";
import rate from "./rate.js";
import dmg from "./dmg.js";
import multi from "./multi.js";
import pierce from "./pierce.js";
import speed from "./speed.js";
import magnet from "./magnet.js";
import hull from "./hull.js";
import nova from "./nova.js";
import stab from "./stab.js";
import crit from "./crit.js";
import critdmg from "./critdmg.js";
import bspd from "./bspd.js";
import size from "./size.js";
import rico from "./rico.js";
import home from "./home.js";
import orb from "./orb.js";
import drone from "./drone.js";
import chain from "./chain.js";
import det from "./det.js";
import frost from "./frost.js";
import leech from "./leech.js";
import thorns from "./thorns.js";
import back from "./back.js";
import split from "./split.js";
import combo from "./combo.js";
import bounty from "./bounty.js";
import graze from "./graze.js";

export const UPGRADE_LIST = [
  rate,
  dmg,
  multi,
  pierce,
  speed,
  magnet,
  hull,
  nova,
  stab,
  crit,
  critdmg,
  bspd,
  size,
  rico,
  home,
  orb,
  drone,
  chain,
  det,
  frost,
  leech,
  thorns,
  back,
  split,
  combo,
  bounty,
  graze,
];

export const UPG = UPGRADE_LIST.map((definition) => ({
  ...definition,
  icon: ICONS[definition.icon],
}));
