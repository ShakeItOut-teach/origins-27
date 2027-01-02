/**
 * Les gestes faits à l'écran que le jeu compte (règle C-17) : seulement des totaux par jour et
 * par palier, rien de personnel. Un geste qui n'est pas dans cette liste n'est pas compté.
 */
import { z } from "zod/mini";
import { ARRIVAL_GESTURES } from "./arrival";
import { COMFORT_GESTURES } from "./comfort";
import { FRIEND_SCREEN_GESTURES } from "./friends";
import { HELP_GESTURES } from "./faq";
import type { QuestId } from "./ids";
import { PIGMENT_GESTURES } from "./pigments";
import { PORTRAIT_GESTURES } from "./portrait";
import { SOUND_GESTURES } from "./sound";
import { TUTORIAL_GESTURES, TUTORIAL_TIMING_GESTURES } from "./tutorials";

/**
 * `goTo` : le champ « Aller à » de la carte ; `stockOpen` : le stock ouvert ; `stockNewSeen` :
 * un objet nouveau vu dans le stock (spécification R-141, section 14) ; `tooOldSeen` : un site
 * resté ouvert, devenu trop ancien pour le serveur, propose de recharger (tâche R-06) ;
 * `foeAtSeen` : un rapport de combat ouvert qui montre où était l'autre camp ; `foeAtMap` :
 * « Voir sur la carte » touché depuis ce rapport (ADR 0063) ; `spotBack` : une page rouverte à
 * l'endroit où on l'avait laissée (ADR 0067).
 * `tab…` : un onglet ouvert ; `rub…` : une rubrique d’onglet ouverte (le jeu par onglets,
 * ADR 0062). `tuto…` et `know…` : les tutos, chacun commencé, fini, passé, et comment ça
 * s'est passé (ADR 0068). `snd…`, `mus…`, `fx…` : le son et ses réglages (ADR 0071). `pig…` : le pigment de la cellule (ADR 0075).
 * Ceux du confort de jeu (ADR 0082) sont décrits dans `comfort.ts`.
 * `newFoeBoost` : un accélérateur gagné contre un nouvel ennemi, compté quand le bandeau de
 * l'attaque rentrée l'annonce (ADR 0080). `rail…` : un repère de la barre du haut (ADR 0128) ouvert d'un
 * toucher — les alertes, le tuto en cours, les événements (ADR 0085). `zoomOn`, `zoomOff` : le zoom à
 * deux doigts rallumé ou recoupé dans l'application installée (ADR 0088). `glyphName` : le nom
 * d'une icône sans texte lu en gardant le doigt dessus (ADR 0089). `barThrough` : un toucher qui
 * traverse la barre des compteurs pour atteindre la cellule, la goutte ou l'océan (ADR 0091).
 * `resourceSheet` : la fiche d'une ressource ouverte en touchant son compteur (ADR 0098).
 * `combatCard` : la carte d'un combat montrée d'elle-même ; `combatDetail` : « Voir le détail »
 * touché sur cette carte ; `returnSummary` : le bilan du retour montré (demande du propriétaire
 * du 11/12/2026). `troopSheet` : une cellule fille choisie d'un toucher au Centrosome (sa fiche
 * dépliée jusqu'à l'ADR 0131) ; `lockedTroops` : une cellule fille fermée, sous cadenas, touchée ;
 * `birthLotTen`, `birthLotHundred`, `birthLotMax` : des naissances lancées par lot de 10, de 100,
 * ou avec « Max » (ADR 0131) ;
 * `birthQueued` : une naissance mise en file
 * derrière une autre (ADR 0096) ; `birthsOutrun` : des naissances lancées alors que la
 * production ne les nourrirait plus (ADR 0103). `updatesOpen` : la page des notes de mise à
 * jour ouverte (ADR 0100, point 8). `autoHarvestNotice` : la fenêtre de la récolte automatique ouverte en
 * l’activant ; `autoHarvestUnderstood` : « J’ai compris » coché, elle ne s’ouvrira plus sur cet
 * appareil (ADR 0101). `buildingHomeLink` : un lien « On y trouve » de la fiche d’un bâtiment touché,
 * qui mène à l’onglet qui l’accueille ; ce lien n’existe plus depuis l’ADR 0125, le nom reste pour
 * les sites encore ouverts dans leur version d’avant et pour relire les totaux déjà comptés.
 * `buildingToHome` : un bâtiment touché dans la cellule, qui mène tout droit à sa page ;
 * `missingBuildingLink` : un bâtiment nommé par le refus
 * « Il vous manque » touché, qui ouvre sa fiche (ADR 0104) ; `missingMoreLink` : son « et n autres »
 * touché, qui mène à la liste complète (course à l’APEX). `rankPathLink` : au Centrosome, le
 * chemin du rang suivant des cellules filles touché, qui mène à sa recherche au Réticulum (lot 3).
 * `landRankLink` : sous la mer, au rang 20, « Voir la course à l’APEX » touché, qui mène à la
 * course (ADR 0115, décision 6).
 * `tournamentSeen` : le tournoi des APEX montré à l’écran de fermeture, une fois par ouverture ;
 * `tournamentMeeting` : une rencontre du joueur ouverte, combat par combat (ADR 0111).
 * `geneGrid` : la grille des gènes ouverte ; `geneRowConfirm` : la confirmation d’une ligne de gènes
 * montrée ; `geneTraitsSwap` : les deux traits croisés avant de prendre ses gènes (ADR 0112).
 * `heroSheet`, la fiche d'un héros ouverte ; `heroCapsule`, une capsule d'œufs ouverte d'un toucher ;
 * `heroChain`, les capsules suivantes ouvertes à la suite ; `heroChances`, « Ce qu'un coffre peut
 * donner » déplié ; `heroDevourPreview`, l'aperçu avant et après de dévorer montré.
 * La légende du « ? » ouverte (G-60) : `legendHeroes` (la page des héros), `legendCollection`,
 * `legendHeroSheet` (la fiche d’un héros), `legendCapsule` (un coffre ouvert), `legendResearch`
 * (une recherche).
 * La lame de la Cellule (ADR 0134) : `slideArrange`, le mode Arranger ouvert ; `slideMove`, un
 * organite déplacé (glissé, posé sur une place libre ou aux flèches) ; `slideWash`, le lavis d'un
 * organite changé ; `slideStain`, le fond de la lame changé ; `cellTable`, la vue Tableau ouverte ;
 * `nextStep`, la carte du prochain pas touchée. L'appui long (ADR 0150) : `slideLift`, un organite
 * soulevé pour être glissé ; `nucleusMenu`, le menu du noyau ouvert ; puis chaque entrée choisie :
 * `cellTable` (« Voir en tableau », le nom d'avant gardé), `menuSlide`, `menuColors`, `menuStain`,
 * `menuReset` ; `slideFromTable`, « Voir la lame » touché dans le tableau. `slideArrange` n'est plus
 * envoyé (Arranger a disparu) : il reste pour les sites encore ouverts dans leur version d'avant et
 * pour relire les totaux déjà comptés.
 * G-60 partout : `legendCell`, la légende du « ? » de la Cellule ouverte ; `legendSheet`, celle de
 * la fiche d'un organite ; `legendEvents`, celle de la liste des événements ;
 * `legendDrills`, celle des pouvoirs militaires ; `legendAlliance`, celle de l'entraide de l'alliance ; `legendHeader`, celle de l'en-tête, dans l'aide ;
 * `legendRail`, celle des alertes et des événements ; `legendApex`, celle de la sortie des eaux ;
 * `legendMap`, celle de la Carte ; `legendForecast`, celle de la prévision d'un combat (fiche d'une
 * proie, d'un rival, du Léviathan) ; `legendDefend`, celle d'un renfort.
 * `eventSheet` : la fiche d'un événement ouverte d'un toucher dans la liste des événements, le
 * seul endroit d'où elle s'ouvre et d'où part la chasse au Léviathan.
 */
export const GESTURES = [
  "goTo",
  "stockOpen",
  "stockNewSeen",
  "tooOldSeen",
  "crowdedSeen",
  "emptyReload",
  "emptyShown",
  "arrivalAccountKept",
  "keptGameSeen",
  "keptGameOpened",
  "passageAsked",
  "passageCodeShown",
  "passageArrived",
  "passageErased",
  "foeAtSeen",
  "foeAtMap",
  "spotBack",
  "tabCell",
  "tabMap",
  "tabEvolve",
  "tabQuests",
  "tabRivals",
  "tabRanking",
  "tabSeason",
  "tabAlliance",
  "rubChart",
  "rubEvents",
  "rubCalendar",
  "rubCell",
  "rubTroops",
  "rubGenes",
  "rubCompanion",
  "rubQuests",
  "rubStock",
  "rubContest",
  "rubRivals",
  "rubDefense",
  "rubReports",
  "rubPower",
  "rubGazette",
  "rubSpecies",
  "rubApex",
  "rubMuseum",
  "rubNews",
  "rubHelp",
  "rubTechs",
  "rubShop",
  "rubPolitics",
  "rubChat",
  "newFoeBoost",
  "railAlerts",
  "railTuto",
  "railEvents",
  "attackBand",
  "zoomOn",
  "zoomOff",
  "glyphName",
  "barThrough",
  "resourceSheet",
  "foldHelpCell",
  "foldHelpGenes",
  "foldHelpFamilies",
  "foldHelpCompanion",
  "foldHelpCentrosome",
  "friendRaiderWarned",
  "friendRaidedUnsent",
  "combatCard",
  "combatDetail",
  "returnSummary",
  "troopSheet",
  "lockedTroops",
  "oldTroops",
  "closedTroops",
  "upgradeShown",
  "birthLast",
  "birthOffered",
  "birthOne",
  "birthTyped",
  "birthSlid",
  "birthLotTen",
  "birthLotHundred",
  "birthLotMax",
  "birthQueued",
  "birthsOutrun",
  "birthsOpen",
  "spliceTroop",
  "spliceTopOn",
  "splicesOpen",
  "spliceUndo",
  "spliceFromNursery",
  "foldHelpSpliceosome",
  "autoHarvestNotice",
  "autoHarvestUnderstood",
  "buildingHomeLink",
  "buildingToHome",
  "arrivalBand",
  "levelFromPage",
  "missingBuildingLink",
  "missingEvolutionLink",
  "missingMoreLink",
  "rankPathLink",
  "landRankLink",
  "tournamentSeen",
  "tournamentMeeting",
  "geneGrid",
  "genesOpen",
  "genesOpenGo",
  "geneRowConfirm",
  "geneTraitsSwap",
  "rubTeam",
  "rubChests",
  "rubCollection",
  "heroSheet",
  "heroPurse",
  "heroPicked",
  "heroPlaced",
  "heroFormed",
  "heroNewsSeen",
  "revengeGo",
  "heroCapsule",
  "heroChain",
  "heroPartySkip",
  "heroSummary",
  "heroChances",
  "heroDevourPreview",
  "legendHeroes",
  "legendCollection",
  "legendHeroSheet",
  "legendCapsule",
  "legendResearch",
  // La légende d’« À savoir », les faits d’un tuto de l’arrivée (ADR 0147).
  "legendKnow",
  "slideArrange",
  "slideMove",
  "slideWash",
  "slideStain",
  "cellTable",
  "nextStep",
  "storyRead",
  "storyEnd",
  "storyDetail",
  "slideLift",
  "slideCut",
  "slideTap",
  "queueSheet",
  "queueBoost",
  "slideFinish",
  "nucleusMenu",
  "menuSlide",
  "menuColors",
  "menuStain",
  "menuReset",
  "slideFromTable",
  "cutMenu",
  "cutMenuTable",
  "cutMenuCut",
  "cutMenuMove",
  "cutPickCell",
  "mapTable",
  "cutTableSort",
  "cutTableTarget",
  "forecastJust",
  "forecastAdd",
  "forecastSpy",
  "partyAll",
  "partyThird",
  "partyJust",
  "partySlid",
  "partyTyped",
  "mapPickCell",
  "cutMarches",
  // G-60 partout : la légende du « ? » ouverte, écran par écran.
  "legendCell",
  "legendSheet",
  "legendQueue",
  "legendPurse",
  "legendEvents",
  "legendDrills",
  "legendAlliance",
  "legendDonate",
  "legendHeader",
  "legendRail",
  "legendApex",
  "legendArrival",
  "legendBattle",
  "legendReports",
  "legendLeague",
  "legendRanking",
  "legendContestPoints",
  "legendContest",
  "legendStory",
  "legendMap",
  "legendForecast",
  "legendDefend",
  "legendMarches",
  "eventSheet",
  "questTrip",
  "questTripOpen",
  "questTripTold",
  "questTripOff",
  "questTripOn",
  "questAllyMap",
  "phoneBack",
  ...TUTORIAL_GESTURES,
  ...TUTORIAL_TIMING_GESTURES,
  ...HELP_GESTURES,
  ...SOUND_GESTURES,
  ...PIGMENT_GESTURES,
  ...COMFORT_GESTURES,
  "updatesOpen",
  // L’arrivée, les vingt premières minutes (ADR 0147).
  ...ARRIVAL_GESTURES,
  ...PORTRAIT_GESTURES,
  ...FRIEND_SCREEN_GESTURES,
] as const;
export type Gesture = (typeof GESTURES)[number];
export const SORTIE_GESTURES = ["sortieOne", "sortieTwo", "sortieThree"] as const;
export type SortieGesture = (typeof SORTIE_GESTURES)[number];
export const MARCH_GESTURES = {
  sent: "marchSent",
  set: "marchSet",
  guards: "guardsPlaced",
} as const;
export type MarchGesture = (typeof MARCH_GESTURES)[keyof typeof MARCH_GESTURES];
export const DONATION_GESTURES = [
  "donationOne",
  "donationMany",
  "donationsGiven",
  "givenToDonations",
  "givenToHelping",
] as const;
export type DonationGesture = (typeof DONATION_GESTURES)[number];
export const SPLICING_GESTURES = [
  "spliceNext",
  "spliceFar",
  "spliceCells",
  "spliceFarCells",
] as const;
export type SplicingGesture = (typeof SPLICING_GESTURES)[number];
export const BOOST_GESTURES = [
  "boostHour",
  "boostFinish",
  "boostAll",
  "boostRankHour",
  "boostRankFinish",
  "boostRankAll",
  "boostBirth",
] as const;
export type BoostGesture = (typeof BOOST_GESTURES)[number];
export const FIRST_RAID_GESTURES = ["raidFirst", "raidFirstTired"] as const;
export type FirstRaidGesture = (typeof FIRST_RAID_GESTURES)[number];
export const QUEST_GESTURES = {
  openHeroChests: "questOpenHeroChests",
  boostBuild: "questBoostBuild",
  startEvolution: "questStartEvolution",
  beatPredator: "questBeatPredator",
  giveAlliance: "questGiveAlliance",
  sayHello: "questSayHello",
  sendEmoji: "questSendEmoji",
  helpAllies: "questHelpAllies",
  takeGift: "questTakeGift",
  nearAlly: "questNearAlly",
} as const satisfies Partial<Record<QuestId, string>>;
export const OTHER_QUEST_GESTURE = "questOther";
export type QuestGesture =
  (typeof QUEST_GESTURES)[keyof typeof QUEST_GESTURES] | typeof OTHER_QUEST_GESTURE;
export const FIRST_HOUR_GESTURES = [
  "hourRefill",
  "hourStayed",
  "hourLater",
  "hourBack",
  "hourUsed",
  "hourLost",
] as const;
export type FirstHourGesture = (typeof FIRST_HOUR_GESTURES)[number];
export const AUTO_BACK_GESTURES = ["autoBack", "autoBackTrips"] as const;
export type AutoBackGesture = (typeof AUTO_BACK_GESTURES)[number];
export const FIRST_HOUR_AWAY_MINUTES = 5;
export const SPLICED_CELLS_MAX = 1000;
/**
 * Au plus, pour un geste, entre deux visites : un compte plus grand serait abîmé ou inventé.
 * La base le vérifie aussi (entre 1 et 1000).
 */
export const GESTURE_MAX = 100;
/** Les totaux sont effacés au bout de ce nombre de jours, comme les autres compteurs (ADR 0023). */
export const GESTURE_KEEP_DAYS = 400;
/** Le compte d'un geste envoyé au serveur : un nombre entier, d'au moins 1. */
export const GestureCountSchema = z.int().check(z.gte(1), z.lte(GESTURE_MAX));
export type Gestures = Partial<Record<Gesture, number>>;
