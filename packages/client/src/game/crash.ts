/**
 * Les erreurs d'affichage, notées par un code stable (règle C-05) : jamais leur message ni
 * leur trace, qui pourraient porter une donnée du joueur. Un code ne change jamais de sens.
 */
export type CrashCode =
  /** Un écran a levé une erreur pendant son rendu : la barrière l'a rattrapée. */
  | "rendu_casse"
  /** Un morceau du jeu chargé à la demande ne s'est pas téléchargé. */
  | "morceau_absent"
  /** PixiJS n'a pas pu démarrer sur cet appareil. */
  | "pixi_init"
  /** Le navigateur a repris le contexte WebGL d'une vue vivante. */
  | "webgl_perdu"
  /** Le dessin d'une vue vivante a levé une erreur. */
  | "dessin_casse"
  /** Le navigateur a refusé de reprendre, d'endormir ou de fermer le son. */
  | "son_casse"
  /** Le morceau de musique ne s’est pas téléchargé, ou le navigateur n’a pas su le lire. */
  | "musique_absente"
  | "film_absent";

/** Assez pour comprendre une panne, jamais assez pour remplir la mémoire. */
const KEPT = 20;
const journal: CrashCode[] = [];

/** Note une erreur d'affichage. */
export function recordCrash(code: CrashCode): void {
  journal.push(code);
  if (journal.length > KEPT) journal.shift();
}

/** Relève les codes notés depuis le dernier relevé, et vide le journal. */
export function takeCrashes(): CrashCode[] {
  return journal.splice(0);
}
