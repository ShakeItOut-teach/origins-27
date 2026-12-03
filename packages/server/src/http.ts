/**
 * Une requête et une réponse, sans HTTP : la fonction Supabase traduit l'une et l'autre. Ainsi
 * tout ce que dit la porte d'entrée du jeu (code, corps, en-têtes) se teste sans Supabase.
 */

export interface GameRequest {
  readonly method: string;
  /** Le chemin de l'adresse : `/functions/v1/jeu/etat`. */
  readonly path: string;
  /** L'en-tête `Authorization`, tel quel ; `null` s'il manque. */
  readonly authorization: string | null;
  /** Le corps lu comme du JSON ; `null` s'il est vide ou illisible. Lu seulement si besoin. */
  readonly body: () => Promise<unknown>;
  /**
   * L'en-tête `cf-connecting-ip`, tel quel ; `null` s'il manque. Il ne sert qu'à faire la
   * marque brouillée de l'adresse (`mark.ts`) et n'est jamais gardé ni journalisé. Que le
   * relais de la plateforme le pose toujours lui-même, à la place de ce que le client enverrait,
   * reste à vérifier en ligne (spécification R-142, parties 5.1 et 13) : tant que ce n'est pas
   * prouvé, la même IP ne fait partir aucune sanction automatique.
   */
  readonly address?: string | null;
}

export interface GameResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  /** Le corps déjà écrit en JSON ; `null` : pas de corps. */
  readonly body: string | null;
}

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
} as const;

export function json(status: number, body: unknown): GameResponse {
  return {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** La réponse à la question du navigateur avant une requête d'une autre adresse. */
export function preflight(): GameResponse {
  return { status: 200, headers: { ...CORS }, body: null };
}

/** Le code HTTP de chaque réponse du jeu. */
export const STATUS = { done: 200, invalid: 400, closed: 403, busy: 409, tooMany: 429 } as const;

/** Une panne qu'on a écrite au journal : la même réponse partout. */
export function serverError(): GameResponse {
  return json(500, { error: "server" });
}
