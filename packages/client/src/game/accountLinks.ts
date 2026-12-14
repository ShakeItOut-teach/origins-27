/**
 * Le compte du joueur : à quoi la partie est liée, et les liens par e-mail. Ce code ne sert
 * qu'à la fiche « Ma partie » et au retour d'un lien : `api.ts` le charge à la demande
 * (règle F-15). Chaque demande de lien porte l'empreinte du secret gardé sur cet appareil :
 * le lien ne s'ouvrira qu'ici (règle F-06).
 */
import { askLink, errorCode } from "./link";
import type { LinkChallenge } from "./link";
import { isRecord } from "./session";
import type { Post, SessionKeeper, SessionStorage } from "./session";

/**
 * Résultat d'une demande de lien : envoyé, adresse refusée, aucune partie liée à cette
 * adresse, trop de demandes, ou panne.
 */
export type LinkResult = "sent" | "invalid" | "unlinked" | "tooMany" | "failed";

export interface Account {
  /** L'e-mail auquel la partie est liée, ou `null` si elle n'est liée à rien. */
  readonly whoAmI: () => Promise<string | null>;
  /**
   * Envoie un lien par e-mail. Si l'adresse est nouvelle, le lien y attache la partie en
   * cours ; si elle a déjà une partie, le lien ouvre cette partie-là sur cet appareil.
   */
  readonly linkEmail: (email: string, returnTo: string) => Promise<LinkResult>;
  /** Session perdue : envoie le lien qui rouvre la partie liée à cette adresse, sans jeton. */
  readonly recover: (email: string, returnTo: string) => Promise<LinkResult>;
}

/** Un appel au service des comptes, avec la session du joueur. */
type AuthCall = (method: "GET" | "PUT", path: string, body: unknown) => Promise<Response>;

/** Un appel au service des comptes, avec ce jeton-là. */
type Request = (method: "GET", path: string, body: null, token: string) => Promise<Response>;

export interface AccountDeps {
  readonly post: Post;
  readonly authCall: AuthCall;
  readonly storage: SessionStorage;
  readonly now: () => number;
}

/** Envoie un lien qui ouvre sur cet appareil la partie déjà liée à cette adresse. */
async function sendOpenLink(
  post: Post,
  email: string,
  returnTo: string,
  proof: LinkChallenge,
): Promise<LinkResult> {
  const back = `redirect_to=${encodeURIComponent(returnTo)}`;
  const open = await post(`/auth/v1/otp?${back}`, { email, create_user: false, ...proof }, null);
  if (open.ok) return "sent";
  if (open.status === 429) return "tooMany";
  // Sans compte à cette adresse, Supabase refuse d'en créer un (create_user: false).
  const code = errorCode(await open.json().catch(() => null));
  return code === "otp_disabled" ? "unlinked" : "failed";
}

/** L'e-mail confirmé d'une réponse de `GET /auth/v1/user`, ou `null`. */
async function readEmail(response: Response): Promise<string | null> {
  if (!response.ok) return null;
  const payload: unknown = await response.json();
  if (!isRecord(payload)) return null;
  return typeof payload.email === "string" && payload.email !== "" ? payload.email : null;
}

/**
 * L'e-mail du compte de cet appareil, lu avec la session déjà rangée ici (renouvelée si son
 * jeton a expiré). Sans session sur l'appareil, rien n'est lu : aucun compte n'est créé.
 */
export async function ownEmailOf(keeper: SessionKeeper, request: Request): Promise<string | null> {
  const current = keeper.current();
  if (current === null) return null;
  const first = await request("GET", "/auth/v1/user", null, current.access);
  if (first.status !== 401 && first.status !== 403) return readEmail(first);
  return readEmail(await request("GET", "/auth/v1/user", null, (await keeper.renew()).access));
}

export function createAccount({ post, authCall, storage, now }: AccountDeps): Account {
  return {
    whoAmI: async () => readEmail(await authCall("GET", "/auth/v1/user", null)),
    async linkEmail(email, returnTo) {
      const back = `redirect_to=${encodeURIComponent(returnTo)}`;
      const proof = await askLink(storage, now(), { purpose: "link", email });
      const attach = await authCall("PUT", `/auth/v1/user?${back}`, { email, ...proof });
      if (attach.ok) return "sent";
      if (attach.status === 429) return "tooMany";
      const code = errorCode(await attach.json().catch(() => null));
      if (code === "email_address_invalid" || code === "validation_failed") return "invalid";
      if (code !== "email_exists") return "failed";

      // Cette adresse a déjà une partie : on envoie un lien pour l'ouvrir ici.
      const open = await askLink(storage, now(), { purpose: "recover", email });
      return sendOpenLink(post, email, returnTo, open);
    },
    recover: async (email, returnTo) =>
      sendOpenLink(
        post,
        email,
        returnTo,
        await askLink(storage, now(), { purpose: "recover", email }),
      ),
  };
}
