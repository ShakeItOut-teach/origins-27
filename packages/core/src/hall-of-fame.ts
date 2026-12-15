/**
 * Le Hall of Fame des saisons passées (ADR 0111, décisions 5 et 13 ; spécification du tournoi,
 * partie 11). Le serveur le lit (`lire_palmares`) et le donne avec la foule ; le moteur le relit
 * ici (règle C-01) et le rend tel quel : la dernière saison en tête, puis les mondes dans l'ordre
 * (26B). Il ne porte ni identifiant de compte, ni place, ni instant d'un joueur (règle C-09) :
 * seulement le nom de l'espèce, sa lignée, sa bannière et ses points.
 *
 * Un appareil d'avant ignore ce champ de la foule (règle C-16).
 */
import { APEX_LINEAGES, BANNER_IDS } from "@o27/data";
import type { BannerId } from "@o27/data";
import type { FameApex, HallOfFameLine, PlayerState } from "./types";

/** Au plus autant de lignes (une par saison et par monde) : le serveur n'en lit pas plus. */
export const HALL_OF_FAME_LINES = 20;
/** Au plus autant d'APEX de la bannière gagnante par ligne, les mieux classés. */
export const HALL_OF_FAME_MEMBERS = 5;
const NAME_MAX = 60;

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBanner = (value: unknown): value is BannerId =>
  BANNER_IDS.some((banner) => banner === value);

/** Un APEX du Hall of Fame, relu champ par champ ; un champ inconnu ne passe pas. */
export function readFameApex(raw: unknown): FameApex | null {
  if (!isRecord(raw)) return null;
  const { name, lineage, banner, points, won, rank } = raw;
  const known = APEX_LINEAGES.find((one) => one === lineage);
  if (
    typeof name !== "string" ||
    name.length === 0 ||
    name.length > NAME_MAX ||
    known === undefined ||
    (banner !== null && !isBanner(banner)) ||
    !isCount(points) ||
    !isCount(won) ||
    !isCount(rank)
  ) {
    return null;
  }
  return { name, lineage: known, banner, points, won, rank };
}

/** La bannière gagnante d'une ligne ; `undefined` si elle est abîmée. */
function readWinner(raw: unknown): HallOfFameLine["winner"] | undefined {
  if (raw === null) return null;
  if (!isRecord(raw) || !isBanner(raw.banner) || !isCount(raw.points) || !isCount(raw.apexes)) {
    return undefined;
  }
  if (!Array.isArray(raw.members)) return undefined;
  const members = raw.members.slice(0, HALL_OF_FAME_MEMBERS).map(readFameApex);
  if (members.some((one) => one === null)) return undefined;
  return {
    banner: raw.banner,
    points: raw.points,
    apexes: raw.apexes,
    members: members.filter((one) => one !== null),
  };
}

function readLine(raw: unknown): HallOfFameLine | null {
  if (!isRecord(raw) || !isCount(raw.seasonStart) || !isCount(raw.world) || raw.world < 1) {
    return null;
  }
  const winner = readWinner(raw.winner);
  const champion = raw.champion === null ? null : readFameApex(raw.champion);
  if (winner === undefined || (raw.champion !== null && champion === null)) return null;
  return { seasonStart: raw.seasonStart, world: raw.world, winner, champion };
}

/**
 * Relit le Hall of Fame venu du serveur, dans son ordre. Une ligne abîmée est écartée sans faire
 * tomber les autres ; `null` si ce n'est pas une liste.
 */
export function readHallOfFame(raw: unknown): readonly HallOfFameLine[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .slice(0, HALL_OF_FAME_LINES)
    .map(readLine)
    .filter((line) => line !== null);
}

/** Le Hall of Fame que la partie connaît : celui de la foule, ou aucun. */
export function hallOfFame(state: PlayerState): readonly HallOfFameLine[] {
  return state.crowd?.hallOfFame ?? [];
}
