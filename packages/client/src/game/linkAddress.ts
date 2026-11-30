/**
 * Ce que l'adresse de la page dit au retour d'un lien reçu par e-mail (voir `link.ts`).
 * Cette partie est lue dès le chargement ; l'échange, dans `link.ts`, ne se charge qu'au
 * besoin (règle F-15).
 */

/** Ce que l'adresse de la page dit au retour d'un lien. */
export interface PageAddress {
  /** La partie `?…` de l'adresse. */
  readonly search: string;
  /** La partie `#…` de l'adresse. */
  readonly hash: string;
}

/**
 * Ce qu'a donné le retour d'un lien : pas de lien, session ouverte, e-mail lié à la partie
 * de cet appareil, lien qui n'a pas été demandé ici (ou qui ne vaut rien), lien expiré, ou
 * panne pendant l'échange.
 */
export type LinkArrival = "none" | "opened" | "linked" | "notHere" | "expired" | "failed";

export type LinkReturn =
  | { readonly kind: "none" }
  | { readonly kind: "code"; readonly code: string }
  | { readonly kind: "refused"; readonly expired: boolean };

export const EXPIRED_CODES = new Set(["otp_expired", "flow_state_expired"]);

/** Ce que dit l'adresse de la page : un code, une erreur de Supabase, une session forgée. */
export function readLinkReturn(address: PageAddress): LinkReturn {
  const query = new URLSearchParams(address.search);
  const fragment = new URLSearchParams(address.hash.replace(/^#/, ""));
  // Supabase Auth pose toujours `error_code` quand le lien échoue (internal/api/verify.go).
  const error = query.get("error_code") ?? fragment.get("error_code");
  if (error !== null) return { kind: "refused", expired: EXPIRED_CODES.has(error) };
  const code = query.get("code");
  if (code !== null && code !== "") return { kind: "code", code };
  // Une session posée dans l'adresse : jamais adoptée, quelle qu'en soit l'origine.
  if (fragment.has("access_token")) return { kind: "refused", expired: false };
  return { kind: "none" };
}

/** Vrai si l'adresse porte quelque chose d'un lien : elle sera nettoyée. */
export function isLinkReturn(address: PageAddress): boolean {
  return readLinkReturn(address).kind !== "none";
}

/**
 * Vrai si l'adresse porte le code d'un lien : la session va peut-être changer, et la partie
 * affichée attend celle du serveur.
 */
export function bringsCode(address: PageAddress): boolean {
  return readLinkReturn(address).kind === "code";
}
