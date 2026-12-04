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
import { z } from "zod";

export const CheatSchema = z.strictObject({
  /** Combien de jours une marque est gardée avant d'être effacée. */
  markDays: z.number().int().min(1).max(30),
  /** La fenêtre où l'on compte les pillages d'un compte sur un autre, en jours. */
  windowDays: z.number().int().min(1).max(30),
  /** Combien de pillages réussis, sur la fenêtre, font « un seul profite ». */
  minRaids: z.number().int().min(2).max(50),
  /** Combien de jours un signalement est gardé après la fin de sa saison (spécification, partie 10). */
  reportDays: z.number().int().min(1).max(30),
});
export type CheatRules = z.infer<typeof CheatSchema>;

export const CHEAT: CheatRules = CheatSchema.parse({
  markDays: 30,
  windowDays: 7,
  minRaids: 3,
  reportDays: 30,
});

/**
 * Au plus 21 comptes dans un signalement : la base en ouvre un autre plutôt que d'en faire
 * grossir un sans fin (`signaler`), et n'en lit pas plus (`lire_triche`). Une borne technique
 * (règle B-12), écrite aussi dans la migration des signalements.
 */
export const CHEAT_REPORT_ACCOUNTS = 21;

// Les champs de la vue du gardien, écrits une fois : le serveur les envoie par des schémas stricts
// (rien de plus ne part), le client les relit par des schémas souples (spécification R-142,
// partie 13) : un champ qu'un serveur plus récent ajoute est écarté sans cacher l'onglet.

/** Un compte d'un signalement, tel que le voit le gardien (jamais d'e-mail ni de marque). */
const accountFields = {
  nom: z.string().max(60).nullable(),
  palier: z.number().int().min(0).nullable(),
  zone: z.number().int().min(0).nullable(),
  place: z.number().int().min(0).nullable(),
  monde: z.number().int().min(1).nullable(),
  /** Un compte de visiteur, sans e-mail. */
  visiteur: z.boolean(),
  /** Dans un pillage : celui qui profite, celui qui est pillé. */
  role: z.enum(["profite", "pille"]).nullable(),
  pillages: z.number().int().min(0),
};

const reportFields = {
  id: z.number().int().min(1),
  /** `meme_ip` : la même adresse seule ; `meme_ip_pillages` : avec des pillages où un seul profite. */
  sorte: z.enum(["meme_ip", "meme_ip_pillages"]),
  /** Heure du serveur, en millisecondes. */
  creeLe: z.number().int(),
};

/** Les marques de son propre compte pour le jour : sert au contrôle de l'en-tête fabriqué. */
const marksField = z.number().int().min(0);

export const CheatAccountSchema = z.strictObject(accountFields);
export type CheatAccount = z.infer<typeof CheatAccountSchema>;

export const CheatReportSchema = z.strictObject({
  ...reportFields,
  comptes: z.array(CheatAccountSchema).max(CHEAT_REPORT_ACCOUNTS),
});
export type CheatReport = z.infer<typeof CheatReportSchema>;

/** Ce que reçoit le gardien sur `POST …/triche` : ce que le serveur envoie, rien de plus. */
export const CheatViewSchema = z.strictObject({
  signalements: z.array(CheatReportSchema).max(50),
  marquesDuJour: marksField,
});
export type CheatView = z.infer<typeof CheatViewSchema>;

/**
 * La même vue, relue par le client : les mêmes champs, et un champ inconnu écarté. Le client n'a
 * que ces types-ci : un champ que le serveur ajoute ne change rien au site tant qu'il ne l'écrit
 * pas ici.
 */
const CheatAccountReadSchema = z.object(accountFields);
export type CheatAccountRead = z.infer<typeof CheatAccountReadSchema>;

export const CheatViewReadSchema = z.object({
  signalements: z
    .array(
      z.object({
        ...reportFields,
        comptes: z.array(CheatAccountReadSchema).max(CHEAT_REPORT_ACCOUNTS),
      }),
    )
    .max(50),
  marquesDuJour: marksField,
});
export type CheatViewRead = z.infer<typeof CheatViewReadSchema>;
