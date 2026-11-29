/**
 * La session du joueur : la lire sur l'appareil, l'y ranger, la renouveler.
 * Le joueur ne remplit rien : à sa première visite il reçoit un compte anonyme, gardé sur
 * l'appareil.
 */

export const SESSION_KEY = "o27.session.v1";
/** La session anonyme d'avant la connexion à un compte : sa partie doit suivre le joueur. */
export const PREVIOUS_KEY = "o27.session.precedente";

export type SessionStorage = Pick<Storage, "getItem" | "setItem">;

export interface Session {
  readonly access: string;
  readonly refresh: string;
}

/** Un appel `POST` au serveur, avec ou sans le jeton du joueur. */
export type Post = (path: string, body: unknown, token: string | null) => Promise<Response>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readSession(value: unknown): Session | null {
  if (!isRecord(value)) return null;
  const access = value.access_token ?? value.access;
  const refresh = value.refresh_token ?? value.refresh;
  return typeof access === "string" && typeof refresh === "string" ? { access, refresh } : null;
}

/** La session rangée sous cette clé, ou `null` si elle est absente ou illisible. */
export function loadSession(storage: SessionStorage, key: string): Session | null {
  try {
    return readSession(JSON.parse(storage.getItem(key) ?? "null"));
  } catch {
    return null;
  }
}

/**
 * Au retour d'un lien reçu par e-mail, l'adresse de la page contient la session du joueur.
 * On la range sur l'appareil. Renvoie vrai si une session a été trouvée.
 */
export function takeSessionFromHash(hash: string, storage: SessionStorage): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const access = params.get("access_token");
  const refresh = params.get("refresh_token");
  if (access === null || refresh === null || access === "" || refresh === "") return false;
  // On garde la session d'avant : le serveur s'en servira pour amener la partie en cours
  // sur le compte, si celui-ci n'en a pas encore.
  const before = storage.getItem(SESSION_KEY);
  if (before !== null && before !== "") storage.setItem(PREVIOUS_KEY, before);
  storage.setItem(SESSION_KEY, JSON.stringify({ access, refresh } satisfies Session));
  return true;
}

export interface SessionKeeper {
  /** La session connue, ou `null` s'il n'y en a pas encore. */
  readonly current: () => Session | null;
  /** Ouvre ou renouvelle la session ; deux demandes en même temps n'en font qu'une. */
  readonly renew: () => Promise<Session>;
  /** Le compte n'existe plus : l'appareil oublie sa session. */
  readonly forget: () => void;
}

export function createSessionKeeper(storage: SessionStorage, post: Post): SessionKeeper {
  let session = loadSession(storage, SESSION_KEY);

  /** Ouvre ou renouvelle la session. Un compte anonyme est créé seulement s'il n'y en a aucun. */
  const openSession = async (): Promise<Session> => {
    if (session !== null) {
      const renewed = await post(
        "/auth/v1/token?grant_type=refresh_token",
        { refresh_token: session.refresh },
        null,
      );
      if (renewed.ok) {
        const next = readSession(await renewed.json());
        if (next !== null) return next;
      } else if (renewed.status !== 400 && renewed.status !== 401) {
        // Panne ou trop d'appels : on réessaiera. Surtout ne pas créer un nouveau compte,
        // le joueur perdrait sa partie.
        throw new Error("serveur indisponible");
      }
    }
    const created = await post("/auth/v1/signup", {}, null);
    const next = created.ok ? readSession(await created.json()) : null;
    if (next === null) throw new Error("connexion impossible");
    return next;
  };

  let opening: Promise<Session> | null = null;
  const renew = (): Promise<Session> => {
    opening ??= openSession()
      .then((next) => {
        session = next;
        storage.setItem(SESSION_KEY, JSON.stringify(next));
        return next;
      })
      .finally(() => {
        opening = null;
      });
    return opening;
  };

  return {
    current: () => session,
    renew,
    forget() {
      session = null;
      storage.setItem(SESSION_KEY, "");
      storage.setItem(PREVIOUS_KEY, "");
    },
  };
}
