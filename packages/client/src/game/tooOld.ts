/**
 * Un site resté ouvert pendant qu'une version plus récente du jeu partait en ligne (règle C-16,
 * tâche R-06). Le serveur envoie alors une partie que ce site ne sait pas lire : réessayer n'y
 * changerait rien. Le dialogue avec le serveur s'arrête, sans boucle, et l'écran propose de
 * recharger la page.
 */
import { isNewerSave } from "@o27/core";
import { noteGesture } from "./gestures";
import type { Remote } from "./store";

/** L'erreur typée « ce site est plus ancien que le serveur » (`clientTooOld`). */
export class ClientTooOld extends Error {
  readonly code = "clientTooOld";

  constructor() {
    super("le serveur est plus récent que ce site");
    this.name = "ClientTooOld";
  }
}

/** Lève `ClientTooOld` si la partie reçue vient d'un serveur plus récent que ce site. */
export function refuseNewerState(state: unknown): void {
  if (isNewerSave(state)) throw new ClientTooOld();
}

/** L'état « mise à jour » : le site est devenu trop ancien. */
export interface Outdated {
  readonly isOutdated: () => boolean;
  readonly subscribe: (listener: () => void) => () => void;
}

/** Une promesse qui ne se règle jamais : celui qui l'attend n'envoie plus rien, ne réessaie plus. */
function never<T>(): Promise<T> {
  return new Promise<T>(() => undefined);
}

/**
 * Le serveur, vu par le magasin du jeu : dès qu'une réponse dit `ClientTooOld`, le site passe à
 * l'état « mise à jour ». Plus aucun appel ne part, et celui en cours ne se règle jamais : le
 * magasin, qui réessaie après un échec, n'a plus d'échec à réessayer.
 */
export function stopWhenTooOld(remote: Remote): { remote: Remote; outdated: Outdated } {
  let outdated = false;
  const listeners = new Set<() => void>();
  const guard = <T>(call: () => Promise<T>): Promise<T> => {
    if (outdated) return never();
    return call().catch((error: unknown) => {
      if (!(error instanceof ClientTooOld)) throw error;
      if (!outdated) {
        outdated = true;
        // Compté sur l'appareil, envoyé à la visite d'après le rechargement (règle C-17).
        noteGesture("tooOldSeen");
        for (const listener of [...listeners]) listener();
      }
      return never<T>();
    });
  };
  return {
    remote: {
      fetchState: (back) => guard(() => remote.fetchState(back)),
      sendOrder: (orderId, order) => guard(() => remote.sendOrder(orderId, order)),
      ...(remote.raiderSeen === undefined ? {} : { raiderSeen: remote.raiderSeen }),
    },
    outdated: {
      isOutdated: () => outdated,
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
  };
}
