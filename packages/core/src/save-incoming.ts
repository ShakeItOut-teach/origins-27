/**
 * L'attaque annoncée dans la sauvegarde (version 23 de l'état, ADR 0104) : le rival, la case
 * d'où part son groupe, l'heure du départ et celle de l'arrivée. Écrite seulement quand une
 * attaque est annoncée : une partie sans annonce s'écrit comme avant. Une forme inattendue est
 * refusée (règle B-20).
 */
import type { IncomingRaid, PlayerState } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Une coordonnée de case : un entier borné, dans la goutte comme dans l'océan. */
function isCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 9999;
}

/** Un organisme de l'océan (« o:12 ») ou un voisin de la goutte (« r:3:-1 »). */
const RIVAL_ID = /^(?:o:\d{1,4}|r:-?\d{1,4}:-?\d{1,4})$/;

export function writeIncoming(state: PlayerState): { incoming?: IncomingRaid } {
  const plan = state.incoming;
  if (plan === null) return {};
  return {
    incoming: {
      rival: plan.rival,
      from: { x: plan.from.x, y: plan.from.y },
      departsAt: plan.departsAt,
      arrivesAt: plan.arrivesAt,
    },
  };
}

/** Avant la version 23, aucune attaque n'était annoncée : la prochaine le sera à son heure. */
export function readIncoming(raw: Readonly<Record<string, unknown>>): IncomingRaid | null {
  const value = raw.incoming;
  if (value === undefined || value === null) return null;
  if (!isRecord(value) || !isRecord(value.from)) {
    throw new TypeError("sauvegarde invalide : attaque annoncée");
  }
  const { rival, departsAt, arrivesAt } = value;
  const { x, y } = value.from;
  if (
    typeof rival !== "string" ||
    !RIVAL_ID.test(rival) ||
    !isCoord(x) ||
    !isCoord(y) ||
    !isCount(departsAt) ||
    !isCount(arrivesAt) ||
    departsAt > arrivesAt
  ) {
    throw new TypeError("sauvegarde invalide : attaque annoncée");
  }
  return { rival, from: { x, y }, departsAt, arrivesAt };
}
