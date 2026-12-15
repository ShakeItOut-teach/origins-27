/**
 * L'entrée d'un APEX dans le tournoi (ADR 0111) : sa partie figée à la fermeture du monde
 * (décision 6) devient une armée qui ne bouge plus. L'APEX lui-même y combat comme une unité
 * (décision 2), à côté de ses cellules filles et de son héros.
 */
import { TOURNAMENT, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { apexLineage } from "./apex";
import { partyOf } from "./hunt";
import { chosenPaths } from "./paths";
import { cellPower } from "./power";
import { defenseParts } from "./rivals";
import { speciesOf } from "./species";
import { modifierPercent } from "./stats";
import type { TournamentEntry, TournamentUnit } from "./tournament";
import type { PlayerState } from "./types";

type Party = Readonly<Record<TroopId, number>>;

/**
 * L'unité APEX : une part de la puissance de la cellule (organites, mutations, évolutions, zone),
 * en attaque et en défense selon la lignée. Choix de Claude (spécification du tournoi, partie 5).
 */
export function apexUnit(state: PlayerState): TournamentUnit {
  const base = cellPower(state);
  const split = TOURNAMENT.lineages[apexLineage(state)];
  return {
    attack: Math.floor((base * split.attackPercent) / 100),
    defense: Math.floor((base * split.defensePercent) / 100),
  };
}

/** Ce qui reste d'un groupe parti, une fois ses morts retirées. */
function survivors(party: Party, losses: Party | null): Party {
  const left = partyOf();
  for (const id of TROOP_IDS) left[id] = Math.max(0, party[id] - (losses?.[id] ?? 0));
  return left;
}

/** Toutes les cellules filles vivantes : à la maison, à la chasse, au pillage, en renfort. */
function wholeArmy(state: PlayerState): Party {
  const away: Party[] = [];
  if (state.hunt !== null)
    away.push(survivors(state.hunt.party, state.hunt.outcome?.losses ?? null));
  if (state.raid !== null)
    away.push(survivors(state.raid.party, state.raid.outcome?.losses ?? null));
  if (state.escort !== null) away.push(survivors(state.escort.party, state.escort.losses));
  const army = partyOf();
  for (const id of TROOP_IDS) {
    army[id] = away.reduce((sum, group) => sum + group[id], state.troops[id]);
  }
  return army;
}

/**
 * L'entrée d'un APEX, depuis sa partie figée ; `null` s'il n'a pas pris pied sur la terre
 * ferme. Les cellules en formation ne sont pas nées ; les voisins et les renforts ne comptent
 * pas : chacun combat avec sa propre armée.
 */
export function tournamentEntry(state: PlayerState): TournamentEntry | null {
  if (state.apex === null || state.apex.place === 0) return null;
  return {
    slot: state.slot,
    name: speciesOf(state).name,
    lineage: apexLineage(state),
    banner: state.alliance?.banner ?? null,
    human: true,
    landedAt: state.apex.endsAt,
    troops: wholeArmy(state),
    paths: chosenPaths(state),
    attackPercent: modifierPercent(state, "attack"),
    defensePercent: modifierPercent(state, "defense"),
    lossesPercent: modifierPercent(state, "losses"),
    wall: defenseParts(state).wall,
    apex: apexUnit(state),
    hero: null,
  };
}
