/**
 * Les limites de débit du serveur (règle B-08) : combien de demandes un joueur peut faire sur
 * chaque chemin, par fenêtre de temps. La base les tient (`prendre_jeton`) ; le serveur les
 * vérifie avant tout autre travail et répond « trop de demandes » au-delà.
 *
 * Ces chiffres sont une proposition technique, pas une décision du propriétaire. Chacun laisse
 * une large marge au-dessus du rythme le plus soutenu d'un vrai joueur (touchers groupés toutes
 * les 0,8 s, réessai toutes les 3 s, discussion relue toutes les 15 s, fils toutes les 30 s,
 * deux onglets ouverts) : le détail est dans l'ADR 0021.
 */
import { z } from "zod/mini";

/** Les chemins du serveur, chacun avec sa limite. Un chemin sans limite ne peut pas exister. */
export const SERVER_ROUTES = [
  "etat",
  "ordre",
  "reprendre",
  "avis",
  "musee",
  "fils",
  "discussion",
  "stats",
  "triche",
  "sanction",
  "supprimer",
  "podium",
  "mutations",
  "notifications",
  "tournoi",
  "demenagement",
  "amis",
  "nom",
  "noms",
  "passage",
  "passage-code",
] as const;
export type ServerRoute = (typeof SERVER_ROUTES)[number];

export const RateLimitSchema = z.strictObject({
  /** Demandes permises dans une fenêtre. */
  max: z.int().check(z.gte(1), z.lte(10_000)),
  /** Durée de la fenêtre, en secondes. */
  windowSeconds: z.int().check(z.gte(1), z.lte(86_400)),
});
export type RateLimit = z.infer<typeof RateLimitSchema>;

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

const LIMITS = {
  etat: { max: 120, windowSeconds: MINUTE },
  ordre: { max: 600, windowSeconds: MINUTE },
  reprendre: { max: 60, windowSeconds: MINUTE },
  avis: { max: 10, windowSeconds: DAY },
  musee: { max: 30, windowSeconds: MINUTE },
  fils: { max: 60, windowSeconds: MINUTE },
  discussion: { max: 90, windowSeconds: MINUTE },
  stats: { max: 30, windowSeconds: MINUTE },
  triche: { max: 30, windowSeconds: MINUTE },
  // « J'ai compris », une fois par sanction : quelques touchers par minute suffisent.
  sanction: { max: 10, windowSeconds: MINUTE },
  supprimer: { max: 10, windowSeconds: MINUTE },
  // L'écran de fermeture redemande le podium tant qu'il se compte (spécification fin de
  // saison, partie 4.3, point 8) : une fois toutes les quelques secondes suffit.
  podium: { max: 30, windowSeconds: MINUTE },
  mutations: { max: 30, windowSeconds: MINUTE },
  // Les notifications (QV-20) : lire la clé, s'abonner, changer ses sortes, se désabonner.
  notifications: { max: 30, windowSeconds: MINUTE },
  // Le tournoi des APEX (ADR 0111) : la page se lit après la fermeture, et se redemande tant que
  // le monde se compte, comme le podium.
  tournoi: { max: 30, windowSeconds: MINUTE },
  // Le déménagement vers la nouvelle adresse du jeu (ADR 0132) : une fois par appareil, et un
  // nouvel essai de temps en temps ; quelques demandes par minute suffisent largement.
  demenagement: { max: 10, windowSeconds: MINUTE },
  amis: { max: 30, windowSeconds: MINUTE },
  nom: { max: 20, windowSeconds: MINUTE },
  noms: { max: 30, windowSeconds: MINUTE },
  passage: { max: 30, windowSeconds: MINUTE },
  "passage-code": { max: 20, windowSeconds: 10 * MINUTE },
} satisfies Record<ServerRoute, RateLimit>;

export const PASSAGE_PACE = { stepSeconds: 4, maxSeconds: 60 } as const;

export const RATE_LIMITS: Readonly<Record<ServerRoute, RateLimit>> = z
  .record(z.enum(SERVER_ROUTES), RateLimitSchema)
  .parse(LIMITS);
