/**
 * L'entrée d'un APEX dans le tournoi (ADR 0111) : sa partie figée à la fermeture du monde
 * (décision 6) devient une armée qui ne bouge plus. L'APEX lui-même (décision 2) et son héros
 * (décision 11) y combattent comme des unités, à côté de ses cellules filles.
 */
import type { ApexLineage } from "@o27/data";
import { apexLineage } from "./apex";
import { chosenPaths } from "./paths";
import { defenseParts } from "./rivals";
import { speciesOf } from "./species";
import { modifierPercent } from "./stats";
import type { TournamentEntry } from "./tournament";
import { apexUnit, tournamentLead } from "./tournament-units";
import { aliveParty } from "./troop-force";
import type { PlayerState } from "./types";

/**
 * L'entrée d'un APEX, depuis sa partie figée ; `null` s'il n'a pas pris pied sur la terre
 * ferme. Les cellules en formation ne sont pas nées ; les voisins et les renforts ne comptent
 * pas : chacun combat avec sa propre armée.
 */
export function tournamentEntry(
  state: PlayerState,
  lineage: ApexLineage = apexLineage(state),
): TournamentEntry | null {
  if (state.apex === null || state.apex.place === 0) return null;
  const home = { ...state, sorties: [] };
  const lead = tournamentLead(state, lineage);
  return {
    slot: state.slot,
    name: speciesOf(state).name,
    lineage,
    banner: state.alliance?.banner ?? null,
    human: true,
    landedAt: state.apex.endsAt,
    troops: aliveParty(state),
    paths: chosenPaths(state),
    attackPercent: lead.percent.attack,
    defensePercent: lead.percent.defense,
    lossesPercent: modifierPercent(home, "losses"),
    wall: defenseParts(state).wall,
    apex: apexUnit(state, lineage),
    hero: lead.unit,
    ...(lead.hero === null ? {} : { heroId: lead.hero }),
  };
}
