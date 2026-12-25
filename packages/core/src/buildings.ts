/**
 * Les quatre bâtiments venus avec l'ADR 0104 : ce qu'ils abritent (un ordre demande son bâtiment
 * au niveau 1, en plus du palier) et ce que fait chacun de leurs niveaux au-delà du premier.
 * Chaque effet est cherché par sa sorte dans `data`, comme ceux des autres organites : c'est la
 * donnée qui dit quel bâtiment fait quoi.
 */
import { BALANCE, ORDER_HOMES, ORGANELLE_IDS } from "@o27/data";
import type { AllianceTechId, OrderType, OrganelleData, OrganelleId, StatId } from "@o27/data";
import { allianceTechLevel, techBonus } from "./banners";
import type { OrganelleNeed, PlayerState } from "./types";

type Effect = OrganelleData["effect"];

/** Le bâtiment qui porte un effet de cette sorte (un seul par sorte, `data` le vérifie). */
function holderOf(kind: Effect["kind"]): OrganelleId | null {
  return ORGANELLE_IDS.find((id) => BALANCE.organelles[id].effect.kind === kind) ?? null;
}

/** Son effet et son niveau bâti ; `null` si aucun bâtiment ne porte cette sorte d’effet. */
function holder(
  state: PlayerState,
  kind: Effect["kind"],
): { readonly effect: Effect; readonly level: number } | null {
  const id = holderOf(kind);
  return id === null
    ? null
    : { effect: BALANCE.organelles[id].effect, level: state.organelles[id] };
}

/** Les niveaux qui comptent pour l'effet : ceux au-delà du premier, qui ouvre la mécanique. */
function beyondFirst(level: number): number {
  return Math.max(0, level - 1);
}

/**
 * Ce qui manque pour jouer cet ordre : son bâtiment au niveau 1, s'il n'est pas encore bâti (un
 * chantier en cours ne compte pas). Vide si rien ne manque.
 */
export function orderNeeds(state: PlayerState, order: OrderType): OrganelleNeed[] {
  const organelle = ORDER_HOMES[order];
  if (organelle === undefined || state.organelles[organelle] >= 1) return [];
  return [{ organelle, level: 1 }];
}

/** Le niveau du bâtiment qui exprime les évolutions (le Plasmide) : 0 s'il n'est pas bâti. */
export function genomeLevel(state: PlayerState): number {
  return holder(state, "genome")?.level ?? 0;
}

/** Le bâtiment qui exprime les évolutions : ce qu'il faudra bâtir pour aller à ce niveau. */
export function genomeNeed(level: number): OrganelleNeed[] {
  const id = holderOf("genome");
  return id === null ? [] : [{ organelle: id, level }];
}

/** L'accélération des recherches qui durent, en pourcentage (le Réticulum). */
export function researchSpeedPercent(state: PlayerState): number {
  const lab = holder(state, "research");
  return lab?.effect.kind === "research" ? lab.effect.percentPerLevel * beyondFirst(lab.level) : 0;
}

/** La durée d'une recherche, que le Réticulum accélère : jamais moins d'une seconde. */
export function researchMs(state: PlayerState, rawMs: number): number {
  return Math.max(1000, Math.floor((rawMs * 100) / (100 + researchSpeedPercent(state))));
}

/**
 * Ce que le Plasmide change au prix d'une mutation, en pourcentage (négatif : moins cher),
 * jamais sous le plancher commun des réductions.
 */
export function mutationCostPercent(state: PlayerState): number {
  const notebook = holder(state, "genome");
  if (notebook?.effect.kind !== "genome") return 0;
  const percent = notebook.effect.mutationCostPercentPerLevel * beyondFirst(notebook.level);
  return Math.max(BALANCE.modifierFloorPercent, percent);
}

export function houseAttackPercent(state: PlayerState): number {
  const home = holder(state, "heroHouse");
  if (home?.effect.kind !== "heroHouse") return 0;
  return home.effect.attackPercentPerLevel * beyondFirst(home.level);
}

export function heroHousePercent(state: PlayerState, stat: StatId): number {
  const { offense, owned } = state.heroes;
  if (stat !== "attack" || offense === null || owned[offense] === undefined) return 0;
  return houseAttackPercent(state);
}

function researched(state: PlayerState, tech: AllianceTechId): number {
  return techBonus(tech, allianceTechLevel(state, tech));
}

export function donationsPerDay(state: PlayerState): number {
  const embassy = holder(state, "embassy");
  const extra =
    embassy?.effect.kind === "embassy"
      ? embassy.effect.donationsPerLevel * beyondFirst(embassy.level)
      : 0;
  return BALANCE.alliance.donation.perDay + extra + researched(state, "donations");
}

/** La part du temps restant qu'ôte l'aide des alliés sur un chantier, en pourcentage. */
export function allianceHelpPercent(state: PlayerState): number {
  const embassy = holder(state, "embassy");
  const extra =
    embassy?.effect.kind === "embassy"
      ? embassy.effect.helpPercentPerLevel * beyondFirst(embassy.level)
      : 0;
  return BALANCE.alliance.help.buildPercent + extra + researched(state, "helping");
}
