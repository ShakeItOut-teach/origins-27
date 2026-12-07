/**
 * Un groupe de cellules filles dans un ordre (chasse, pillage, renforts…) : son schéma, à part de
 * `schema.ts`. Une sorte absente vaut zéro : un appareil d'avant une troupe nouvelle envoie
 * encore des groupes que le serveur accepte (règle C-16).
 */
import { z } from "zod";
import type { TROOP_IDS } from "./ids";

const troopCount = z.number().int().min(0).max(100_000);
/** Un groupe : combien de cellules filles de chaque sorte. Une sorte absente vaut zéro. */
export const PartySchema = z.strictObject({
  hunter: troopCount,
  armored: troopCount,
  swift: troopCount,
  toxic: troopCount.default(0),
  guardian: troopCount.default(0),
  scout: troopCount.default(0),
  carrier: troopCount.default(0),
  rotifer: troopCount.default(0),
  tardigrade: troopCount.default(0),
  copepod: troopCount.default(0),
  salp: troopCount.default(0),
  chaetognath: troopCount.default(0),
  ostracod: troopCount.default(0),
  krill: troopCount.default(0),
  larvacean: troopCount.default(0),
  eurypterid: troopCount.default(0),
  trilobite: troopCount.default(0),
  conodont: troopCount.default(0),
  nautiloid: troopCount.default(0),
  diatom: troopCount.default(0),
  beggiatoa: troopCount.default(0),
  metopus: troopCount.default(0),
  nauplius: troopCount.default(0),
  erythropsidinium: troopCount.default(0),
  foraminifer: troopCount.default(0),
  coccolithophore: troopCount.default(0),
  volvox: troopCount.default(0),
  ctenophore: troopCount.default(0),
} satisfies Record<(typeof TROOP_IDS)[number], unknown>);
