/**
 * La foule : les autres humains de la saison. Un humain prend, aux yeux des autres, la place de
 * l'organisme simulé qui occupait la sienne (monde partagé, étape 1).
 * La foule est une entrée du calcul, donnée par le serveur : le moteur reste pur.
 */
import { APEX_LINEAGES, BALANCE, BANNER_IDS, GENE_FAMILIES, RANKING_IDS } from "@o27/data";
import type { BannerId, RankingId } from "@o27/data";
import type { ApexLanding, Crowd, HumanCard, PlayerState, Politics } from "./types";

/**
 * Un monde a autant de places que d'organismes : une vitrine par place, jamais plus. Une vitrine
 * hors de ces places ne prendrait la place d'aucun organisme : elle est écartée, pour qu'aucun
 * humain compté ne soit invisible.
 */
const WORLD_PLACES = BALANCE.world.organisms;
const NAME_MAX = 60;
/** Au plus autant de prises relues ; le serveur n'en demande pas plus à la base. */
export const CROWD_MAX_TAKEN = 5000;
const DEPOSIT_ID = /^d:-?\d{1,4}:-?\d{1,4}:\d{1,9}$/;

const NONE: ReadonlyMap<number, HumanCard> = new Map();

let lastCrowd: Crowd | undefined;
let lastSlot = -1;
let lastMap: ReadonlyMap<number, HumanCard> = NONE;
let lastStamp = "";

/** La case propre d’une vitrine, dans l’empreinte : un humain qui se déplace la change. */
function cellMark(card: HumanCard): string {
  return card.x === undefined ? "" : `:${String(card.x)}:${String(card.y)}`;
}

function refresh(state: PlayerState): void {
  const crowd = state.crowd;
  if (crowd === lastCrowd && state.slot === lastSlot) return;
  lastCrowd = crowd;
  lastSlot = state.slot;
  if (crowd === undefined || crowd.cards.length === 0) {
    lastMap = NONE;
    lastStamp = "";
    return;
  }
  const map = new Map<number, HumanCard>();
  for (const card of crowd.cards) if (card.slot !== state.slot) map.set(card.slot, card);
  lastMap = map;
  lastStamp = [...map.values()]
    .map(
      (card) => `${String(card.slot)}@${String(card.seenAt)}${card.banner ?? ""}${cellMark(card)}`,
    )
    .join();
}

/** Les autres humains, par place. Le joueur lui-même n'y est jamais. */
export function humansBySlot(state: PlayerState): ReadonlyMap<number, HumanCard> {
  refresh(state);
  return lastMap;
}

/** Une empreinte de la foule : elle change dès qu'une vitrine change. Sert aux mémoires de calcul. */
export function crowdStamp(state: PlayerState): string {
  refresh(state);
  return lastStamp;
}

/** Le nombre d'humains dans l'océan de son monde, le joueur compris. */
export function humanCount(state: PlayerState): number {
  return humansBySlot(state).size + 1;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Une place du monde : celle d'un organisme que l'humain remplace. */
function isWorldPlace(value: unknown): value is number {
  return isCount(value) && value < WORLD_PLACES;
}

/** Une coordonnée de case : un entier, dans les bornes de l'ordre de déplacement. */
function isCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 999;
}

/** La case propre d'une vitrine (R-141) ; une vitrine sans case, ou abîmée, n'en a pas. */
function readCell(raw: Readonly<Record<string, unknown>>): Pick<HumanCard, "x" | "y"> {
  return isCoord(raw.x) && isCoord(raw.y) ? { x: raw.x, y: raw.y } : {};
}

/** La sortie des eaux d'une vitrine (BP-04) ; abîmée, la vitrine reste, sans APEX. */
function readApex(raw: unknown): Pick<HumanCard, "apex"> {
  if (!isRecord(raw)) return {};
  const lineage = APEX_LINEAGES.find((entry) => entry === raw.lineage);
  const { at, place } = raw;
  if (lineage === undefined || !isCount(at) || !isCount(place) || place === 0) return {};
  return { apex: { lineage, at, place } };
}

function readCard(raw: unknown): HumanCard | null {
  if (!isRecord(raw)) return null;
  const { slot, name, hue, tier, zone, scores, week, contest, seenAt } = raw;
  // Une vitrine d'avant les familles n'en a pas : elle compte comme sans gène.
  const family = GENE_FAMILIES.find((entry) => entry === raw.family) ?? null;
  // Une vitrine d'avant les bancs n'a ni bannière ni contribution.
  const banner = BANNER_IDS.find((entry) => entry === raw.banner) ?? null;
  const given = isCount(raw.given) ? raw.given : 0;
  // Une vitrine d'avant les combats entre humains ne dit pas jusqu'à quand il est à l'abri.
  const shield = isCount(raw.shield) ? raw.shield : 0;
  if (
    !isWorldPlace(slot) ||
    typeof name !== "string" ||
    name.length === 0 ||
    name.length > NAME_MAX ||
    !isCount(hue) ||
    hue >= 360 ||
    !isCount(tier) ||
    !isCount(zone) ||
    !isCount(week) ||
    !isCount(contest) ||
    !isCount(seenAt) ||
    !isRecord(scores)
  ) {
    return null;
  }
  const read: Partial<Record<RankingId, number>> = {};
  for (const id of RANKING_IDS) {
    // Le classement des combats entre humains est venu après : une vieille vitrine y a 0.
    const value = id === "duel" && scores[id] === undefined ? 0 : scores[id];
    if (!isCount(value)) return null;
    read[id] = value;
  }
  return {
    slot,
    name,
    hue,
    tier,
    zone,
    scores: read as Record<RankingId, number>,
    week,
    contest,
    seenAt,
    family,
    banner,
    given,
    shield,
    ...readCell(raw),
    ...readApex(raw.apex),
  };
}

function readTaken(raw: unknown): Readonly<Record<string, number>> | null {
  if (!isRecord(raw)) return null;
  const taken: Record<string, number> = {};
  let count = 0;
  for (const [id, amount] of Object.entries(raw)) {
    if (count >= CROWD_MAX_TAKEN) break;
    // Un nombre venu de la base peut arriver en texte (bigint).
    const value = typeof amount === "string" ? Number(amount) : amount;
    if (!DEPOSIT_ID.test(id) || !isCount(value)) continue;
    taken[id] = value;
    count += 1;
  }
  return count === 0 ? null : taken;
}

function isBannerId(value: unknown): value is BannerId {
  return BANNER_IDS.some((banner) => banner === value);
}

function isSlot(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value < 10_000;
}

/** Relit la politique venue du serveur. Ce qui n'en a pas la forme est écarté. */
export function readPolitics(raw: unknown): Politics | null {
  if (!isRecord(raw)) return null;
  const leaders: Partial<Record<BannerId, number>> = {};
  if (isRecord(raw.leaders)) {
    for (const [banner, slot] of Object.entries(raw.leaders)) {
      const value = typeof slot === "string" ? Number(slot) : slot;
      if (isBannerId(banner) && isSlot(value)) leaders[banner] = value;
    }
  }
  const wars: [BannerId, BannerId][] = [];
  if (Array.isArray(raw.wars)) {
    for (const entry of raw.wars.slice(0, 60)) {
      if (!Array.isArray(entry)) continue;
      const [from, to] = entry as unknown[];
      if (isBannerId(from) && isBannerId(to) && from !== to) wars.push([from, to]);
    }
  }
  const votes: Partial<Record<BannerId, Record<string, number>>> = {};
  if (isRecord(raw.votes)) {
    for (const [banner, tally] of Object.entries(raw.votes)) {
      if (!isBannerId(banner) || !isRecord(tally)) continue;
      const counts: Record<string, number> = {};
      for (const [slot, count] of Object.entries(tally)) {
        const value = typeof count === "string" ? Number(count) : count;
        if (/^\d{1,4}$/.test(slot) && isSlot(value)) counts[slot] = value;
      }
      votes[banner] = counts;
    }
  }
  return { leaders, wars, votes };
}

/** Un nombre venu de la base peut arriver en texte (bigint). */
function countOf(value: unknown): number | null {
  const number = typeof value === "string" ? Number(value) : value;
  return isCount(number) ? number : null;
}

/**
 * Relit les sorties des eaux venues du serveur : une par place du monde, la plus tôt si une place
 * revient. `null` si le serveur ne les a pas données.
 */
function readLandings(raw: unknown): ApexLanding[] | null {
  if (!Array.isArray(raw)) return null;
  const bySlot = new Map<number, number>();
  for (const entry of raw.slice(0, WORLD_PLACES)) {
    if (!isRecord(entry) || typeof entry.slot !== "number" || entry.slot >= WORLD_PLACES) continue;
    const slot = countOf(entry.slot);
    const at = countOf(entry.at);
    if (slot === null || at === null) continue;
    const known = bySlot.get(slot);
    if (known === undefined || at < known) bySlot.set(slot, at);
  }
  return [...bySlot].map(([slot, at]) => ({ slot, at }));
}

/**
 * Relit une foule venue du réseau ou de la base. Une vitrine mal formée est ignorée, sans faire
 * échouer les autres ; une place en double garde la vitrine la plus récente.
 */
export function readCrowd(raw: unknown): Crowd {
  const list =
    isRecord(raw) && Array.isArray(raw.cards) ? raw.cards : Array.isArray(raw) ? raw : [];
  const bySlot = new Map<number, HumanCard>();
  for (const entry of list.slice(0, WORLD_PLACES)) {
    const card = readCard(entry);
    if (card === null) continue;
    const known = bySlot.get(card.slot);
    if (known === undefined || known.seenAt < card.seenAt) bySlot.set(card.slot, card);
  }
  const cards = [...bySlot.values()].sort((one, other) => one.slot - other.slot);
  const taken = isRecord(raw) ? readTaken(raw.taken) : null;
  // La politique des bannières : chefs, guerres, voix.
  const politics = isRecord(raw) ? readPolitics(raw.politics) : null;
  const landings = isRecord(raw) ? readLandings(raw.landings) : null;
  return {
    cards,
    ...(taken === null ? {} : { taken }),
    ...(politics === null ? {} : { politics }),
    ...(landings === null ? {} : { landings }),
  };
}

/**
 * La foule telle que le joueur la voit (règle B-18) : des sorties des eaux des autres, seulement
 * celles déjà arrivées, que leur vitrine montre aussi. Celles encore en route restent au serveur.
 */
export function crowdSeen(state: PlayerState): PlayerState {
  const crowd = state.crowd;
  if (crowd?.landings === undefined) return state;
  const landings = crowd.landings.filter((landing) => landing.at <= state.now);
  return { ...state, crowd: { ...crowd, landings } };
}

/**
 * Ce que les autres humains ont pris dans un gisement : le total connu du serveur, moins la
 * part du joueur lui-même.
 */
export function othersTaken(state: PlayerState, depositId: string): number {
  const all = state.crowd?.taken?.[depositId] ?? 0;
  return Math.max(0, all - (state.taken[depositId] ?? 0));
}

/** Le même état, avec cette foule. */
export function withCrowd(state: PlayerState, crowd: Crowd): PlayerState {
  return { ...state, crowd };
}

/** Les autres espèces humaines d'une bannière : son banc, le joueur mis à part. */
export function benchOf(state: PlayerState, banner: BannerId): readonly HumanCard[] {
  return [...humansBySlot(state).values()]
    .filter((card) => card.banner === banner)
    .sort((one, other) => other.given - one.given || one.slot - other.slot);
}

/** Les points versés par les autres humains d'une bannière. */
export function benchPoints(state: PlayerState, banner: BannerId): number {
  let total = 0;
  for (const card of humansBySlot(state).values()) if (card.banner === banner) total += card.given;
  return total;
}

/** Combien d'autres humains sous chaque bannière. */
export function humansPerBanner(state: PlayerState): Readonly<Record<BannerId, number>> {
  const counts: Record<BannerId, number> = { aby: 0, krk: 0, mer: 0, tox: 0, lum: 0, nox: 0 };
  for (const card of humansBySlot(state).values())
    if (card.banner !== null) counts[card.banner] += 1;
  return counts;
}
