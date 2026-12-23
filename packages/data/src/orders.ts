/**
 * Les ordres du joueur (sortis de schema.ts, au-dessus du plafond de lignes) : le serveur valide
 * toute entrée avec ces schémas.
 */
import { z } from "zod";
import {
  ALLIANCE_SHOP_IDS,
  ALLIANCE_TECH_IDS,
  BANNER_IDS,
  BOOST_TARGETS,
  DRILL_IDS,
  EVOLUTION_IDS,
  GENE_FAMILIES,
  MUTATION_IDS,
  ORGANELLE_IDS,
  PATH_IDS,
  TROOP_IDS,
  TUTORIAL_IDS,
  UNDO_TARGETS,
} from "./ids";
import { HERO_IDS, HERO_SLOTS, HEROES } from "./heroes";
import { PIGMENT_IDS } from "./pigments";
import { PartySchema } from "./party";

const RIVAL_ID = /^(r:-?\d{1,6}:-?\d{1,6}|o:\d{1,4})$/;
const TRIP_ID =
  /^(-?\d{1,6}:-?\d{1,6}|d:-?\d{1,4}:-?\d{1,4}:\d{1,9}|v:-?\d{1,4}:-?\d{1,4}:\d{1,9}:\d)$/;
const QUARRY_ID = /^(h:-?\d{1,6}:-?\d{1,6}|[pe]:-?\d{1,4}:-?\d{1,4}:\d{1,9})$/;
const DEPOSIT_ID = /^(d:-?\d{1,4}:-?\d{1,4}:\d{1,9}|v:-?\d{1,4}:-?\d{1,4}:\d{1,9}:\d)$/;

/** Le plus grand nombre de cellules filles qu'un ordre accepte : la borne refuse l'absurde. */
export const TRAIN_COUNT_MAX = 1_000_000;

/** Un ordre envoyé par le joueur. Le serveur valide toute entrée avec ce schéma. */
export const OrderSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("harvest"), taps: z.number().int().min(1).max(100) }),
  z.strictObject({ type: z.literal("build"), organelle: z.enum(ORGANELLE_IDS) }),
  z.strictObject({ type: z.literal("upgrade"), organelle: z.enum(ORGANELLE_IDS) }),
  /** Ancien choix d'une mutation tirée : refusé depuis la grille (ADR 0112), lu pour un vieux site. */
  z.strictObject({ type: z.literal("chooseMutation"), mutation: z.enum(MUTATION_IDS) }),
  /** Un lieu est désigné par sa case : « colonne:ligne ». */
  z.strictObject({
    type: z.literal("sendExpedition"),
    place: z.string().regex(/^-?\d{1,6}:-?\d{1,6}$/),
  }),
  z.strictObject({
    type: z.literal("cancelExpedition"),
    target: z.string().regex(TRIP_ID).optional(),
  }),
  z.strictObject({
    type: z.literal("trainTroop"),
    troop: z.enum(TROOP_IDS),
    // Aucun plafond de jeu : la borne ne sert qu'à refuser un nombre absurde.
    count: z.number().int().min(1).max(TRAIN_COUNT_MAX),
  }),
  /** Une proie est désignée par sa case, précédée de « h: ». */
  z.strictObject({
    type: z.literal("sendHunt"),
    prey: z.string().regex(/^h:-?\d{1,6}:-?\d{1,6}$/),
    party: PartySchema,
  }),
  z.strictObject({ type: z.literal("strikeHunt"), target: z.string().regex(QUARRY_ID).optional() }),
  z.strictObject({ type: z.literal("cancelHunt"), target: z.string().regex(QUARRY_ID).optional() }),
  /** Ancien achat d'un tirage : refusé depuis la grille (ADR 0112), lu pour un vieux site. */
  z.strictObject({ type: z.literal("buyMutation") }),
  /**
   * Prendre les gènes de la ligne ouverte de la grille, dans l'ordre du joueur : le premier
   * prolonge son premier trait, le second son second (ADR 0112).
   */
  z.strictObject({
    type: z.literal("chooseGenes"),
    genes: z.array(z.enum(MUTATION_IDS)).min(1).max(GENE_FAMILIES.length),
  }),
  /** Ouvrir le coffre d'une quête terminée, désignée par sa position dans la liste du jour. */
  z.strictObject({ type: z.literal("claimQuest"), index: z.number().int().min(0).max(9) }),
  /**
   * Un rival est désigné par sa place dans la goutte, précédée de « r: », ou, dans l'océan,
   * par son numéro d'organisme, précédé de « o: ».
   */
  z.strictObject({ type: z.literal("spyRival"), rival: z.string().regex(RIVAL_ID) }),
  z.strictObject({
    type: z.literal("sendRaid"),
    rival: z.string().regex(RIVAL_ID),
    party: PartySchema,
  }),
  z.strictObject({ type: z.literal("strikeRaid"), target: z.string().regex(RIVAL_ID).optional() }),
  /**
   * Envoyer des cellules filles défendre un allié humain attaqué : l'attaque (son numéro dans la
   * file du serveur) et la place de l'allié dans l'océan.
   */
  z.strictObject({
    type: z.literal("reinforceAlly"),
    attack: z.uuid(),
    slot: z.number().int().min(0).max(9999),
    party: PartySchema,
  }),
  z.strictObject({ type: z.literal("cancelRaid"), target: z.string().regex(RIVAL_ID).optional() }),
  /** Exprimer le niveau suivant d'une évolution, dans le Noyau. */
  z.strictObject({ type: z.literal("research"), evolution: z.enum(EVOLUTION_IDS) }),
  /** Passer en mode absent : une longue protection, que la première attaque envoyée fait tomber. */
  z.strictObject({ type: z.literal("goAway") }),
  /** Choisir l'heure de son bouclier de nuit : la minute du jour (temps universel) où il commence. */
  z.strictObject({ type: z.literal("setNight"), minute: z.number().int().min(0).max(1439) }),
  /**
   * Récolter un gisement commun, désigné par son secteur et son cycle : « d:colonne:ligne:cycle »,
   * ou un gisement né d'un événement : « v:colonne:ligne:cycle:numéro ».
   */
  z.strictObject({ type: z.literal("gather"), deposit: z.string().regex(DEPOSIT_ID) }),
  /** Affronter le Léviathan d'un événement : « e:colonne:ligne:cycle ». */
  z.strictObject({
    type: z.literal("huntLeviathan"),
    event: z.string().regex(/^e:-?\d{1,4}:-?\d{1,4}:\d{1,9}$/),
    party: PartySchema,
  }),
  /** Se ranger sous une bannière (ou en changer). */
  z.strictObject({ type: z.literal("joinAlliance"), banner: z.enum(BANNER_IDS) }),
  /** Voter pour le chef de sa bannière : une espèce humaine du banc, ou soi-même (sa place). */
  z.strictObject({
    type: z.literal("voteLeader"),
    slot: z.number().int().min(0).max(9999),
  }),
  /** Le chef déclare la guerre à une autre bannière, ou fait la paix avec elle. */
  z.strictObject({ type: z.literal("declareWar"), banner: z.enum(BANNER_IDS) }),
  z.strictObject({ type: z.literal("makePeace"), banner: z.enum(BANNER_IDS) }),
  /** Donner des ressources à une technologie de son alliance. */
  z.strictObject({ type: z.literal("donate"), tech: z.enum(ALLIANCE_TECH_IDS) }),
  /** Officier : choisir la technologie que l'alliance recommande. */
  z.strictObject({ type: z.literal("recommend"), tech: z.enum(ALLIANCE_TECH_IDS) }),
  /** Répondre à toutes les demandes d'aide des autres membres. */
  z.strictObject({ type: z.literal("helpAllies") }),
  /** Demander l'aide des alliés pour le chantier en cours. */
  z.strictObject({ type: z.literal("askHelp") }),
  /** Prendre le cadeau d'alliance du jour. */
  z.strictObject({ type: z.literal("claimGift") }),
  /** Recevoir la petite récompense d'un tuto fini, une fois par saison (ADR 0070). */
  z.strictObject({ type: z.literal("claimTutorial"), tutorial: z.enum(TUTORIAL_IDS) }),
  /** Donner à sa cellule la teinte d'un pigment, gratuitement et quand on veut (ADR 0075). */
  z.strictObject({ type: z.literal("choosePigment"), pigment: z.enum(PIGMENT_IDS) }),
  /** Recherche militaire : prendre le niveau suivant d'un pouvoir. */
  z.strictObject({ type: z.literal("drill"), power: z.enum(DRILL_IDS) }),
  /** Rechercher au Réticulum le rang suivant des cellules filles (lot 3, ADR 0104). */
  z.strictObject({ type: z.literal("researchRank") }),
  /** Lancer la sortie des eaux : la course à l'APEX. */
  z.strictObject({ type: z.literal("leaveWater") }),
  /** Prendre une branche des 27 chemins, pour toute la saison : sa fourche s'en déduit. */
  z.strictObject({ type: z.literal("choosePath"), path: z.enum(PATH_IDS) }),
  /** Récolte automatique : au retour d'une récolte, les cellules repartent toutes seules. */
  z.strictObject({ type: z.literal("setAutoHarvest"), on: z.boolean() }),
  /** Retirer le dernier chantier de la file : il est remboursé. */
  z.strictObject({ type: z.literal("unqueue") }),
  /** Annuler ce qu'on vient de lancer, dans la minute : tout est rendu (QV-12). */
  z.strictObject({ type: z.literal("undoStart"), target: z.enum(UNDO_TARGETS) }),
  /** Ouvrir un coffre de récompense en attente, désigné par sa place dans la liste. */
  z.strictObject({ type: z.literal("openReward"), index: z.number().int().min(0).max(99) }),
  /** Dépenser un accélérateur sur le chantier ou sur l'évolution en cours. */
  z.strictObject({ type: z.literal("useBoost"), target: z.enum(BOOST_TARGETS) }),
  /** Acheter dans la boutique d'alliance, avec ses crédits. */
  z.strictObject({ type: z.literal("buyAlliance"), item: z.enum(ALLIANCE_SHOP_IDS) }),
  /** Chasser un prédateur de l'océan, désigné par son secteur et son cycle : « p:colonne:ligne:cycle ». */
  z.strictObject({
    type: z.literal("huntPredator"),
    predator: z.string().regex(/^p:-?\d{1,4}:-?\d{1,4}:\d{1,9}$/),
    party: PartySchema,
  }),
  /** Apprivoiser un prédateur : on le bat sans le tuer, il devient le compagnon du joueur. */
  z.strictObject({
    type: z.literal("tamePredator"),
    predator: z.string().regex(/^p:-?\d{1,4}:-?\d{1,4}:\d{1,9}$/),
    party: PartySchema,
  }),
  /** Partager un gène d'une famille avec son compagnon. */
  z.strictObject({ type: z.literal("shareGene"), family: z.enum(GENE_FAMILIES) }),
  /** Relâcher son compagnon, pour en apprivoiser un autre. */
  z.strictObject({ type: z.literal("releaseCompanion") }),
  /** Remonter d'une zone vers la surface. */
  z.strictObject({ type: z.literal("migrate") }),
  /** Se déplacer, lentement, vers une case libre de sa zone (R-141). */
  z.strictObject({
    type: z.literal("moveCell"),
    x: z.number().int().min(-999).max(999),
    y: z.number().int().min(-999).max(999),
  }),
  /** Ouvrir des coffres de héros, un ou plusieurs d'un coup (ADR 0135). */
  z.strictObject({
    type: z.literal("openHeroChest"),
    count: z.number().int().min(1).max(HEROES.openAtOnce),
  }),
  /** Mettre un héros à une place, ou la laisser vide (`null`). */
  z.strictObject({
    type: z.literal("assignHero"),
    slot: z.enum(HERO_SLOTS),
    hero: z.enum(HERO_IDS).nullable(),
  }),
  /** Faire monter un héros d'un niveau, en payant de l'ambre. */
  z.strictObject({ type: z.literal("levelUpHero"), hero: z.enum(HERO_IDS) }),
  /** Un héros en dévore un autre : il garde une part de sa force, l'autre disparaît. */
  z.strictObject({
    type: z.literal("devourHero"),
    eater: z.enum(HERO_IDS),
    eaten: z.enum(HERO_IDS),
  }),
]);
export type Order = z.infer<typeof OrderSchema>;

/** Ce que le client envoie pour passer un ordre. L'identifiant sert à ne jamais le compter deux fois. */
export const OrderRequestSchema = z.strictObject({ orderId: z.uuid(), order: OrderSchema });
export type OrderRequest = z.infer<typeof OrderRequestSchema>;
