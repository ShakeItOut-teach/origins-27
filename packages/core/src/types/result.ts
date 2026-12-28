// Ce que rend un ordre : un nouvel état et ses événements, ou une erreur typée.
import type { EvolutionId, OrganelleId } from "@o27/data";
import type { GameEvent } from "./events";
import type { PlayerState } from "./state";

export type OrderErrorCode =
  /** L'heure fournie est antérieure à l'état. */
  | "timeBackwards"
  /** La mécanique n'est pas encore débloquée pour ce joueur. */
  | "locked"
  | "tooFast"
  | "storageFull"
  | "alreadyBuilt"
  | "notBuilt"
  | "maxLevel"
  | "busy"
  | "sortiesFull"
  | "sameTarget"
  | "whichSortie"
  | "insufficient"
  | "noOffer"
  | "notInOffer"
  | "unknownPlace"
  | "placeResting"
  | "noEnergy"
  | "noExpedition"
  /** Rien à annuler : la minute est passée, ou ce qui a été lancé a déjà avancé (QV-12). */
  | "nothingToUndo"
  | "troopsFull"
  | "noTroops"
  | "unknownPrey"
  | "noHunt"
  /** Le groupe n'est pas (ou plus) face à la proie. */
  | "notFighting"
  | "tooLate"
  | "offerPending"
  | "noMoreMutations"
  | "noQuest"
  | "questNotDone"
  | "alreadyClaimed"
  | "unknownRival"
  | "rivalClosed"
  | "alreadySpied"
  | "noRaid"
  | "awayResting"
  | "nightResting"
  | "zoneClosed"
  | "depleted"
  | "surface"
  | "unknownPredator"
  /**
   * Plus produit par le moteur depuis la fin du tirage de saison (RJ-03, ADR 0069) : les douze
   * évolutions s'expriment toutes. Gardé parce qu'il s'échange (règle C-16) : un serveur
   * d'avant RJ-03, encore en ligne, peut refuser ainsi l'ordre d'un nouveau client ; un
   * ancien ordre refusé ainsi se rejoue tel quel. Le plan de la rejouabilité (RJ-03) dit
   * jusqu'à quand.
   */
  | "dormant"
  | "needsNucleus"
  /**
   * L'organite est au plus haut rang de la mer : le rang de plus ne s'ouvre qu'une fois la lignée
   * sortie des eaux (ADR 0115, décision 6).
   */
  | "needsLand"
  /**
   * Il manque un bâtiment, ou un niveau de bâtiment : le refus porte la liste de ce qui manque
   * (`missing`), pour que l’écran dise le chemin (ADR 0104).
   */
  | "needsOrganelle"
  | "needsEvolution"
  | "researching"
  | "unknownEvent"
  /** On n'espionne ni n'attaque un membre de sa propre alliance. */
  | "ally"
  /** Plus aucune sonde dans les Récepteurs : il faut attendre qu'une se forme. */
  | "noSpies"
  | "human"
  /** Une espèce humaine encore protégée : avant le palier 6, on ne l'attaque pas. */
  | "newcomer"
  /** Une espèce humaine qui n'a pas la moitié de votre puissance. */
  | "tooWeak"
  /** Déjà trois attaques aujourd'hui contre cette espèce. */
  | "tooOften"
  /** L'espèce visée est à l'abri (bouclier, mode absent, nuit). */
  | "shielded"
  /** Cette attaque n'existe pas, ou elle a déjà eu lieu. */
  | "noAttack"
  /** On ne renforce qu'une espèce humaine de sa propre bannière. */
  | "notAlly"
  /** Le vote du chef n'est pas encore ouvert. */
  | "voteClosed"
  /** Seul le chef de la bannière déclare la guerre ou fait la paix. */
  | "notLeader"
  | "alreadyAtWar"
  | "notAtWar"
  | "noAlliance"
  | "sameAlliance"
  | "donationsDone"
  | "notOfficer"
  | "noHelp"
  | "noConstruction"
  | "alreadyHelped"
  | "noCredits"
  | "energyFull"
  | "noChest"
  | "noHero"
  | "notEarned"
  /** Ce héros ne va pas à cette place : un héros d'attaque ne garde pas la cellule. */
  | "wrongSlot"
  /** Un héros ne se dévore pas lui-même. */
  | "sameHero"
  | "notWeaker"
  | "heroAway"
  | "tooSmallMeal"
  | "maxStars"
  | "noCells"
  | "noBoost"
  /** Ni chantier ni évolution en cours : rien à hâter. */
  | "nothingToBoost"
  /** La file de chantiers est vide : rien à retirer. */
  | "queueEmpty"
  /** Une attaque vise le joueur et n'a pas encore eu son combat : il ne se déplace pas. */
  | "underAttack"
  /** Un organisme est trop près de cette case (ou c'est déjà la sienne). */
  | "cellTaken"
  /** Cette case n'est pas dans la zone du joueur : on change de zone en remontant. */
  | "otherZone"
  /** Un déplacement est déjà en route. */
  | "moving"
  /** Une branche est déjà prise à cette fourche : le choix est sans retour (27 chemins). */
  | "alreadyChosen"
  | "wrongTroop"
  | "needsResearch"
  /** Cette troupe est celle d'une branche que le joueur n'a pas prise : elle est fermée. */
  | "pathClosed";

/** Un bâtiment qui manque, et le niveau qu’il lui faudrait : « Symbiosome 1 ». */
export interface OrganelleNeed {
  readonly organelle: OrganelleId;
  readonly level: number;
}

export interface EvolutionNeed {
  readonly evolution: EvolutionId;
  readonly level: number;
}

export type OrderResult =
  | { readonly ok: true; readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | {
      readonly ok: false;
      readonly error: OrderErrorCode;
      /** Avec `needsOrganelle` seulement : ce qui manque, dans l’ordre où le bâtir. */
      readonly missing?: readonly OrganelleNeed[];
    };

export interface Step {
  readonly state: PlayerState;
  readonly events: readonly GameEvent[];
}
