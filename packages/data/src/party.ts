/**
 * Un groupe de cellules filles dans un ordre (chasse, pillage, renforts…) : son schéma, à part de
 * `schema.ts`. Une sorte absente vaut zéro : un appareil d'avant une troupe nouvelle envoie
 * encore des groupes que le serveur accepte (règle C-16).
 */
import { z } from "zod/mini";
import type { TROOP_IDS } from "./ids";

const troopCount = z.int().check(z.gte(0), z.lte(100_000));
/** Un groupe : combien de cellules filles de chaque sorte. Une sorte absente vaut zéro. */
export const PartySchema = z.strictObject({
  hunter: troopCount,
  armored: troopCount,
  swift: troopCount,
  toxic: z._default(troopCount, 0),
  guardian: z._default(troopCount, 0),
  scout: z._default(troopCount, 0),
  carrier: z._default(troopCount, 0),
  rotifer: z._default(troopCount, 0),
  tardigrade: z._default(troopCount, 0),
  copepod: z._default(troopCount, 0),
  salp: z._default(troopCount, 0),
  chaetognath: z._default(troopCount, 0),
  ostracod: z._default(troopCount, 0),
  krill: z._default(troopCount, 0),
  larvacean: z._default(troopCount, 0),
  eurypterid: z._default(troopCount, 0),
  trilobite: z._default(troopCount, 0),
  conodont: z._default(troopCount, 0),
  nautiloid: z._default(troopCount, 0),
  diatom: z._default(troopCount, 0),
  beggiatoa: z._default(troopCount, 0),
  metopus: z._default(troopCount, 0),
  nauplius: z._default(troopCount, 0),
  erythropsidinium: z._default(troopCount, 0),
  foraminifer: z._default(troopCount, 0),
  coccolithophore: z._default(troopCount, 0),
  volvox: z._default(troopCount, 0),
  ctenophore: z._default(troopCount, 0),
} satisfies Record<(typeof TROOP_IDS)[number], unknown>);
