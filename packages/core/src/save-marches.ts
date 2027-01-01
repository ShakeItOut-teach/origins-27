import { HEROES, HERO_IDS, TROOP_IDS } from "@o27/data";
import type { HeroId, TroopId } from "@o27/data";
import { slotAccepts } from "./heroes";
import { partyOf, partySize } from "./hunt";
import type { Party } from "./hunt";
import { MARCHES, newMarches } from "./marches";
import { isCount, isRecord, readCounts } from "./save-guards";
import { LATER_TROOPS } from "./save-parts";
import { writeTroops } from "./save-paths";
import type { Heroes, MarchPlan, Marches, PlayerState } from "./types";

type Raw = Readonly<Record<string, unknown>>;
type Saved = Pick<PlayerState, "troops" | "guards" | "marches">;

const FIRST_VERSION_WITH_TROOPS = 3;
const FIRST_VERSION_WITH_MARCHES = 57;

function invalid(what: string): never {
  throw new TypeError(`sauvegarde invalide : ${what}`);
}

const writeParty = (party: Party): Partial<Record<TroopId, number>> =>
  Object.fromEntries(TROOP_IDS.filter((id) => party[id] > 0).map((id) => [id, party[id]]));

export const newArmy = (): Saved => ({
  troops: partyOf(),
  guards: partyOf(),
  marches: newMarches(),
});

export function writeArmy({ troops, guards, marches }: PlayerState): Raw {
  const { custom, plans } = marches;
  const empty =
    !custom && plans.every(({ hero, party }) => hero === null && partySize(party) === 0);
  return {
    troops: writeTroops(troops),
    ...(partySize(guards) === 0 ? {} : { guards: writeParty(guards) }),
    ...(empty
      ? {}
      : {
          marches: {
            custom,
            plans: plans.map(({ hero, party }) => ({ hero, party: writeParty(party) })),
          },
        }),
  };
}

function readParty(value: unknown, what: string): Record<TroopId, number> {
  if (!isRecord(value)) return invalid(what);
  const party = partyOf();
  for (const [key, count] of Object.entries(value)) {
    const id = TROOP_IDS.find((troop) => troop === key);
    if (id === undefined || !isCount(count)) return invalid(what);
    party[id] = count;
  }
  return party;
}

function readPlan(value: unknown, march: number, { owned }: Heroes): MarchPlan {
  const what = "marches";
  if (!isRecord(value)) return invalid(what);
  const party = readParty(value.party, what);
  if (value.hero === null) return { hero: null, party };
  const hero: HeroId | undefined = HERO_IDS.find((id) => id === value.hero);
  if (hero === undefined || march === 0 || owned[hero] === undefined) return invalid(what);
  return slotAccepts(HEROES.heroes[hero].role, "offense") ? { hero, party } : invalid(what);
}

function readPlans(value: unknown, heroes: Heroes): Marches {
  if (!isRecord(value) || typeof value.custom !== "boolean" || !Array.isArray(value.plans)) {
    return invalid("marches");
  }
  if (value.plans.length !== MARCHES.length) return invalid("marches");
  const plans = value.plans.map((plan, march) => readPlan(plan, march, heroes));
  const leads = [...plans.map(({ hero }) => hero), heroes.offense, heroes.defense].filter(
    (hero) => hero !== null,
  );
  return new Set(leads).size === leads.length
    ? { custom: value.custom, plans }
    : invalid("marches");
}

export function readArmy(raw: Raw, version: number, heroes: Heroes): Saved {
  if (version < FIRST_VERSION_WITH_TROOPS) return newArmy();
  const troops = readCounts(TROOP_IDS, raw.troops, LATER_TROOPS);
  if (version < FIRST_VERSION_WITH_MARCHES) return { ...newArmy(), troops };
  const guards = raw.guards === undefined ? partyOf() : readParty(raw.guards, "gardes");
  for (const id of TROOP_IDS) guards[id] = Math.min(guards[id], troops[id]);
  return {
    troops,
    guards,
    marches: raw.marches === undefined ? newMarches() : readPlans(raw.marches, heroes),
  };
}
