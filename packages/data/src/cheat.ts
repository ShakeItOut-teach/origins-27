/**
 * La lutte contre la triche (tâche R-142, ADR 0054, ADR 0055). Le jeu garde une marque brouillée
 * de l'adresse IP de chaque visite, pour repérer deux cellules venues de la même adresse. Le
 * propriétaire a décidé de la garder 30 jours (ADR 0054, section 5) : le schéma refuse plus.
 *
 * « Un seul profite » (spécification R-142, partie 5.2) : sur `windowDays` jours, un compte en a
 * pillé un autre au moins `minRaids` fois, et l'autre ne l'a jamais pillé. Avec la même IP, c'est
 * un signalement de triche ; sans la même IP ni lien d'amis, rien (ADR 0055, section 2). Ces deux
 * chiffres sont une proposition de départ, à régler par `equilibrage`.
 */
import { z } from "zod/mini";

export const CheatSchema = z.strictObject({
  /** Combien de jours une marque est gardée avant d'être effacée. */
  markDays: z.int().check(z.gte(1), z.lte(30)),
  /** La fenêtre où l'on compte les pillages d'un compte sur un autre, en jours. */
  windowDays: z.int().check(z.gte(1), z.lte(30)),
  /** Combien de pillages réussis, sur la fenêtre, font « un seul profite ». */
  minRaids: z.int().check(z.gte(2), z.lte(50)),
  /** Combien de jours un signalement est gardé après la fin de sa saison (spécification, partie 10). */
  reportDays: z.int().check(z.gte(1), z.lte(30)),
  /**
   * Des amis qui jouent ensemble (ADR 0061) : dans un signalement, « Tricheur » n'est
   * possible que pour un compte dont l'écart entre ce qu'il a pris aux autres et ce qu'ils lui
   * ont pris dépasse ce pourcentage de ce qu'il a pris.
   */
  friendsGapPercent: z.int().check(z.gte(0), z.lte(100)),
});
export type CheatRules = z.infer<typeof CheatSchema>;

export const CHEAT: CheatRules = CheatSchema.parse({
  markDays: 30,
  windowDays: 7,
  minRaids: 3,
  reportDays: 30,
  // « à l'équilibre de 20% d'écart » (ADR 0061, section 2).
  friendsGapPercent: 20,
});

/**
 * Au plus 21 comptes dans un signalement : la base en ouvre un autre plutôt que d'en faire
 * grossir un sans fin (`signaler`), et n'en lit pas plus (`lire_triche`, `lire_triche_et_sanctions`). Une borne technique
 * (règle B-12), écrite aussi dans la migration des signalements.
 */
export const CHEAT_REPORT_ACCOUNTS = 21;

/*
 * Les formes de ce que voit le gardien. Le serveur les relit **strictes** : un champ en trop (une
 * adresse, une marque, un e-mail) fait refuser la réponse de la base, et rien ne sort. Le client
 * les relit **souples** (`z.object`, qui écarte un champ inconnu au lieu de refuser) : un champ
 * nouveau, venu d'un serveur plus récent que son site, ne cache pas l'onglet (spécification
 * R-142, partie 13). Il lit aussi les champs de R-142d (numéro, butin, sanctions, mesures), mais
 * « s'ils sont là » : la réponse d'un serveur d'avant, qui ne les envoie pas, se lit encore
 * (R-142d2). Le site n'en fait rien tant qu'il ne les a pas.
 */

/** Un compte d'un signalement, tel que le client le lit (jamais d'e-mail ni de marque). */
const accountReadFields = {
  nom: z.nullable(z.string().check(z.maxLength(60))),
  palier: z.nullable(z.int().check(z.gte(0))),
  zone: z.nullable(z.int().check(z.gte(0))),
  place: z.nullable(z.int().check(z.gte(0))),
  monde: z.nullable(z.int().check(z.gte(1))),
  /** Un compte de visiteur, sans e-mail. */
  visiteur: z.boolean(),
  /** Dans un pillage : celui qui profite, celui qui est pillé. */
  role: z.nullable(z.enum(["profite", "pille"])),
  pillages: z.int().check(z.gte(0)),
};
/** Un compte d'un signalement, tel que le serveur l'envoie. */
const accountFields = {
  ...accountReadFields,
  /**
   * Le numéro du compte dans le signalement, pour le juger : jamais son identifiant de compte
   * (règle B-18).
   */
  numero: z.int().check(z.gte(1)),
  /** Le butin qu'il a pris aux autres comptes du signalement, cette saison (ADR 0061). */
  pris: z.int().check(z.gte(0)),
  /** Le butin que les autres comptes du signalement lui ont pris, cette saison. */
  subi: z.int().check(z.gte(0)),
  /** « Tricheur » lui est-il possible (ADR 0058, section 5 ; ADR 0061) ? */
  tricheurPossible: z.boolean(),
  ami: z.boolean(),
};
const reportFields = {
  id: z.int().check(z.gte(1)),
  sorte: z.enum(["meme_ip", "meme_ip_pillages", "amis_pillages"]),
  /** Heure du serveur, en millisecondes. */
  creeLe: z.int(),
};
const SANCTION_KINDS = ["avertissement", "avertissement_pille"] as const;
const sanctionFields = {
  id: z.int().check(z.gte(1)),
  nom: z.nullable(z.string().check(z.maxLength(60))),
  sorte: z.enum(SANCTION_KINDS),
  role: z.enum(["tricheur", "nourrissiere"]),
  etat: z.enum(["en_cours", "annulee"]),
  /** Qui l'a fait partir : le jeu (une triche vue par lui) ou un gardien. */
  par: z.enum(["jeu", "gardien"]),
  creeLe: z.int(),
  /** Le joueur a touché « J'ai compris ». */
  vue: z.boolean(),
};
/** Les mesures de la saison (règle C-17), sans personne. */
const measureFields = {
  ecartes: z.int().check(z.gte(0)),
  juges: z.int().check(z.gte(0)),
  avertissements: z.int().check(z.gte(0)),
  /** Les sanctions qu'a fait partir le jeu (une triche vue par lui), sans gardien. */
  parLeJeu: z.int().check(z.gte(0)),
  /** Les sanctions que le joueur a vues (« J'ai compris »). */
  vues: z.int().check(z.gte(0)),
};
const strictMeasureFields = { ...measureFields, amisPilles: z.int().check(z.gte(0)) };
/** Les marques de son propre compte pour le jour : sert au contrôle de l'en-tête fabriqué. */
const marksField = { marquesDuJour: z.int().check(z.gte(0)) };

const strict = {
  account: z.strictObject(accountFields),
  report: z.strictObject({
    ...reportFields,
    comptes: z.array(z.strictObject(accountFields)).check(z.maxLength(CHEAT_REPORT_ACCOUNTS)),
  }),
  sanction: z.strictObject(sanctionFields),
};

export const CheatAccountSchema = strict.account;
export type CheatAccount = z.infer<typeof CheatAccountSchema>;
export const CheatReportSchema = strict.report;
export type CheatReport = z.infer<typeof CheatReportSchema>;
export const CheatSanctionSchema = strict.sanction;
export type CheatSanction = z.infer<typeof CheatSanctionSchema>;

/** Ce que reçoit le gardien sur `POST …/triche`, relu par le serveur. */
export const CheatViewSchema = z.strictObject({
  signalements: z.array(strict.report).check(z.maxLength(50)),
  sanctions: z.array(strict.sanction).check(z.maxLength(50)),
  mesures: z.strictObject(strictMeasureFields),
  ...marksField,
});
export type CheatView = z.infer<typeof CheatViewSchema>;

/**
 * La même vue, relue par le client : les champs qu'il connaît, et un champ inconnu écarté. Le
 * client n'a que ces types-ci : un champ que le serveur ajoute ne change rien au site tant qu'il
 * ne l'écrit pas ici.
 */
const CheatAccountReadSchema = z.object({
  ...accountReadFields,
  numero: z.optional(accountFields.numero),
  pris: z.optional(accountFields.pris),
  subi: z.optional(accountFields.subi),
  tricheurPossible: z.optional(accountFields.tricheurPossible),
  ami: z.optional(accountFields.ami),
});
export type CheatAccountRead = z.infer<typeof CheatAccountReadSchema>;

/**
 * Une sanction, relue par le client. Sa sorte, son rôle, son état et qui l'a fait partir sont lus
 * comme des mots : une sorte qu'un serveur plus récent ajoute (le bannissement, R-142e) se montre
 * sous un nom général au lieu de cacher l'onglet.
 */
const word = z.string().check(z.minLength(1), z.maxLength(40));
const CheatSanctionReadSchema = z.object({
  ...sanctionFields,
  sorte: word,
  role: word,
  etat: word,
  par: word,
});
export type CheatSanctionRead = z.infer<typeof CheatSanctionReadSchema>;
const CheatMeasuresReadSchema = z.object({
  ...measureFields,
  amisPilles: z.optional(strictMeasureFields.amisPilles),
});
export type CheatMeasuresRead = z.infer<typeof CheatMeasuresReadSchema>;

export const CheatViewReadSchema = z.object({
  signalements: z
    .array(
      z.object({
        ...reportFields,
        sorte: word,
        comptes: z.array(CheatAccountReadSchema).check(z.maxLength(CHEAT_REPORT_ACCOUNTS)),
      }),
    )
    .check(z.maxLength(50)),
  sanctions: z.optional(z.array(CheatSanctionReadSchema).check(z.maxLength(50))),
  mesures: z.optional(CheatMeasuresReadSchema),
  ...marksField,
});
export type CheatViewRead = z.infer<typeof CheatViewReadSchema>;

/** Le verdict du gardien pour un compte d'un signalement (« Triche », partie 6.2). */
export const CHEAT_VERDICTS = ["tricheur", "nourrissiere", "pas_concerne"] as const;
export type CheatVerdict = (typeof CHEAT_VERDICTS)[number];

/**
 * « Triche » : un verdict par compte du signalement (21 au plus), désigné par son numéro. La base
 * vérifie que ce sont bien ses comptes, tous, et que « Tricheur » y est possible.
 */
export const CheatJudgmentSchema = z.strictObject({
  id: z.int().check(z.gte(1)),
  comptes: z
    .array(z.strictObject({ numero: z.int().check(z.gte(1)), verdict: z.enum(CHEAT_VERDICTS) }))
    .check(z.minLength(1), z.maxLength(CHEAT_REPORT_ACCOUNTS)),
});
export type CheatJudgment = z.infer<typeof CheatJudgmentSchema>;

/**
 * La sanction qu'un joueur n'a pas encore vue, jointe à la réponse de `/etat` : sa fenêtre
 * reste tant qu'il n'a pas touché « J'ai compris » (spécification, partie 7).
 */
export const SanctionNoticeSchema = z.strictObject({
  id: z.int().check(z.gte(1)),
  sorte: z.enum(SANCTION_KINDS),
});
export type SanctionNotice = z.infer<typeof SanctionNoticeSchema>;

/**
 * La même, relue par le client dans la réponse de `/etat` : une sorte qu'il ne connaît pas encore
 * est lue, et il n'en montre pas la fenêtre.
 */
export const SanctionNoticeReadSchema = z.object({
  id: z.int().check(z.gte(1)),
  sorte: word,
});
export type SanctionNoticeRead = z.infer<typeof SanctionNoticeReadSchema>;
