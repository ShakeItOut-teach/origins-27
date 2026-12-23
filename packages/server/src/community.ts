/**
 * Autour du jeu : la mesure d'audience, les avis et le Muséum. Rien ici ne change une partie.
 * Le serveur note qui vient et ce qui est joué, pour savoir si le jeu plaît ; il garde les
 * avis des joueurs ; il garde la planche de fin de saison. La base est derrière
 * `CommunityRepository`, ce qui permet de tester sans Supabase.
 */
import {
  DAY_MS,
  deserializeState,
  gatherDrawn,
  museumPlate,
  seasonDay,
  seasonOver,
  sortieAt,
  spiedLevel,
  totalPower,
} from "@o27/core";
import type { MuseumPlate, PlayerState } from "@o27/core";
import {
  BALANCE,
  FEEDBACK_PER_DAY,
  FeedbackSchema,
  GESTURES,
  GestureCountSchema,
  OrderRequestSchema,
  VisitInfoSchema,
  elementTier,
} from "@o27/data";
import type { DeviceKind, Gestures, Order, OrderType, PathId } from "@o27/data";
import { isRecord } from "./db";
import type { OrderReply, Repository } from "./service";

/** Le jour d'un instant, en heure universelle : « 2027-01-31 ». Le même pour tous les joueurs. */
export function dayOf(at: number): string {
  return new Date(at).toISOString().slice(0, 10);
}

/** Le palier où le Muséum s'ouvre, d'après la table de déblocage. */
const MUSEUM_TIER = elementTier("museum");

/** Une visite : le joueur a ouvert le jeu. */
export interface VisitRecord {
  readonly playerId: string;
  readonly day: string;
  readonly seasonDay: number;
  readonly tier: number;
  readonly power: number;
  /** Ce que l'appareil dit de lui ; `null` s'il n'a rien dit de lisible. */
  readonly lang: "fr" | "en" | null;
  readonly device: DeviceKind | null;
  readonly installed: boolean | null;
  /** Le mot court du lien par lequel le joueur est arrivé. Seule la première visite compte. */
  readonly source: string | null;
  /** La planche du Muséum à garder, dès que le Muséum est ouvert, jusqu'à la fermeture. */
  readonly plate: MuseumPlate | null;
  /** Les gestes faits à l'écran depuis la visite d'avant, comptés par l'appareil (règle C-17). */
  readonly gestures: Gestures;
}

/**
 * Les gestes que l'appareil a comptés. Un geste inconnu (d'un appareil plus récent) ou un compte
 * abîmé est laissé : le reste compte quand même.
 */
function readGestures(body: unknown): Gestures {
  if (!isRecord(body) || !isRecord(body.gestures)) return {};
  const sent = body.gestures;
  const found: Gestures = {};
  for (const gesture of GESTURES) {
    const parsed = GestureCountSchema.safeParse(sent[gesture]);
    if (parsed.success) found[gesture] = parsed.data;
  }
  return found;
}

function readInfo(body: unknown) {
  if (typeof body !== "object" || body === null || !("info" in body)) return null;
  const parsed = VisitInfoSchema.safeParse(body.info);
  return parsed.success ? parsed.data : null;
}

/** Ce que le serveur note d'une visite. `body` vient du client : rien n'y est sûr. */
export function describeVisit(
  playerId: string,
  state: PlayerState,
  now: number,
  body: unknown,
): VisitRecord {
  const info = readInfo(body);
  return {
    playerId,
    day: dayOf(now),
    seasonDay: seasonDay(state, now),
    tier: state.tier,
    power: totalPower(state),
    lang: info?.lang ?? null,
    device: info?.device ?? null,
    installed: info?.installed ?? null,
    source: info?.source ?? null,
    // Après la fermeture, la planche n'est plus écrite par la visite : c'est le lot qui fige la
    // partie qui l'écrit, une fois (R-139).
    plate: state.tier >= MUSEUM_TIER && !seasonOver(state, now) ? museumPlate(state) : null,
    gestures: readGestures(body),
  };
}

/** Un ordre reçu : son type, et si les règles l'ont accepté. */
export interface OrderRecord {
  readonly playerId: string;
  readonly day: string;
  readonly seasonDay: number;
  readonly tier: number;
  /**
   * Le type de l'ordre ; pour une branche des 27 chemins, avec elle : `choosePath:fermentation`.
   * Le choix du corps dit aussi l'espèce, souffle et perception à la suite :
   * `choosePath:shell:fermentation:ocellus`. Une attaque d'un joueur qui a pris sa perception dit
   * aussi s'il avait espionné sa cible : `sendRaid:ocellus:spied` ou `sendRaid:ocellus:blind` ;
   * chez qui a pris son corps, celui-ci à la fin : `sendRaid:ocellus:blind:greatPredator`.
   */
  readonly type:
    | OrderType
    | `choosePath:${PathId}`
    | `choosePath:${PathId}:${PathId}:${PathId}`
    | `sendRaid:${PathId}:${"spied" | "blind"}`
    | `sendRaid:${PathId}:${"spied" | "blind"}:${PathId}`;
  readonly ok: boolean;
  /** Le motif du refus ; `null` pour un ordre accepté. */
  readonly error: string | null;
}

/**
 * Le type noté d'un ordre. Une branche choisie garde son nom : on compte ainsi, jour par jour,
 * combien de joueurs prennent chaque branche (règle C-17), sans table nouvelle. Une attaque, chez
 * qui a pris sa perception, garde sa branche et dit si la même cible était espionnée à cet
 * instant (un rapport encore valable) : la part des attaques précédées d'un espionnage, selon la
 * branche (RJ-07). Sans perception, l'attaque reste notée `sendRaid`, comme avant. Chez qui a
 * pris son corps, celui-ci s'ajoute à la fin : les attaques du Grand prédateur se comptent (RJ-09),
 * et les lectures d'avant (`sendRaid:%`, `sendRaid:<perception>:spied%`) les comptent toujours.
 */
function recordedType(order: Order, state: PlayerState): OrderRecord["type"] {
  if (order.type === "choosePath") return choiceType(order.path, state);
  const sense = state.paths.sense?.path;
  if (order.type !== "sendRaid" || sense === undefined) return order.type;
  const spied = spiedLevel(state, order.rival) > 0 ? "spied" : "blind";
  const body = state.paths.body?.path;
  return body === undefined ? `sendRaid:${sense}:${spied}` : `sendRaid:${sense}:${spied}:${body}`;
}

/**
 * Le type noté d'un choix de branche. Le choix du corps, la dernière fourche, garde aussi le
 * souffle et la perception déjà pris : on compte ainsi les 27 espèces (RJ-08), sans nom ni
 * identifiant. Tant que l'espèce n'est pas complète, la branche seule.
 */
function choiceType(path: PathId, state: PlayerState): OrderRecord["type"] {
  const breath = state.paths.breath?.path;
  const sense = state.paths.sense?.path;
  if (BALANCE.paths.branches[path].fork !== "body" || breath === undefined || sense === undefined) {
    return `choosePath:${path}`;
  }
  return `choosePath:${path}:${breath}:${sense}`;
}

/** Ce que le serveur note d'un ordre traité. Rien, si la demande n'a pas abouti. */
export function describeOrder(
  playerId: string,
  now: number,
  body: unknown,
  reply: OrderReply,
): OrderRecord | null {
  if (reply.status !== "done") return null;
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success) return null;
  return {
    playerId,
    day: dayOf(now),
    seasonDay: seasonDay(reply.state, now),
    tier: reply.state.tier,
    type: recordedType(parsed.data.order, reply.state),
    ok: reply.outcome.ok,
    error: reply.outcome.ok ? null : reply.outcome.error,
  };
}

/** Ce qu'un humain vient de charger dans un gisement partagé. */
export interface TakeRecord {
  /** Qui a pris : la base en tire son monde (chaque monde a ses gisements). */
  readonly player: string;
  readonly deposit: string;
  /** En millionièmes d'unité. */
  readonly amount: number;
}

/**
 * Une récolte acceptée vide un peu le gisement pour tous les humains : le serveur note ce qui
 * est parti. Rien pour tout autre ordre, ni pour un ordre rejoué (déjà noté la première fois).
 */
export function describeTake(
  playerId: string,
  body: unknown,
  reply: OrderReply,
): TakeRecord | null {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return null;
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success || parsed.data.order.type !== "gather") return null;
  const expedition = sortieAt(reply.state, "expedition", parsed.data.order.deposit);
  if (expedition === null) return null;
  // Ce que la récolte a retiré du gisement, pas ce qu'elle rapporte : sur la terre ferme, un
  // gisement né d'un événement rapporte plus qu'il ne perd (ADR 0115, décision 5).
  return {
    player: playerId,
    deposit: expedition.place,
    amount: gatherDrawn(reply.state, expedition),
  };
}

export function describeReturn(playerId: string, reply: OrderReply): TakeRecord | null {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return null;
  const recall = reply.outcome.events.find((event) => event.type === "expeditionCancelled");
  if (recall?.place === undefined || recall.drawn === undefined) return null;
  return { player: playerId, deposit: recall.place, amount: recall.drawn };
}

/** Un avis de joueur, tel qu'il est gardé. */
export interface FeedbackRecord {
  readonly playerId: string;
  readonly day: string;
  readonly seasonDay: number;
  readonly tier: number;
  readonly rating: number | null;
  readonly text: string;
  readonly lang: "fr" | "en";
}

export interface CommunityRepository {
  /**
   * Garde un avis, sauf si le joueur en a déjà donné `limit` ce jour-là : alors rien n'est
   * écrit et la réponse est `false`.
   */
  readonly addFeedback: (record: FeedbackRecord, limit: number) => Promise<boolean>;
}

export interface FeedbackDeps {
  readonly repo: Pick<Repository, "load">;
  readonly community: CommunityRepository;
  readonly clock: () => number;
  readonly seasonStart: number;
}

export type FeedbackReply =
  | { readonly status: "done" }
  /** L'avis est vide, trop long ou mal formé. */
  | { readonly status: "invalid" }
  /** Trop d'avis aujourd'hui pour ce joueur. */
  | { readonly status: "tooMany" };

/** Reçoit l'avis d'un joueur déjà identifié. `body` vient du client : rien n'y est sûr. */
export async function handleFeedback(
  deps: FeedbackDeps,
  playerId: string,
  body: unknown,
): Promise<FeedbackReply> {
  const parsed = FeedbackSchema.safeParse(body);
  if (!parsed.success) return { status: "invalid" };
  const now = deps.clock();
  const stored = await deps.repo.load(playerId);
  // Un joueur sans partie peut donner son avis : il est au tout début.
  const state = stored === null ? null : deserializeState(stored.state);
  const kept = await deps.community.addFeedback(
    {
      playerId,
      day: dayOf(now),
      seasonDay:
        state === null
          ? Math.floor(Math.max(0, now - deps.seasonStart) / DAY_MS) + 1
          : seasonDay(state, now),
      tier: state?.tier ?? 0,
      rating: parsed.data.rating,
      text: parsed.data.text,
      lang: parsed.data.lang,
    },
    FEEDBACK_PER_DAY,
  );
  return { status: kept ? "done" : "tooMany" };
}

export interface MemoryCommunity extends CommunityRepository {
  /** Les avis gardés, pour les tests. */
  readonly feedback: () => readonly FeedbackRecord[];
}

/** Une base en mémoire, avec les mêmes garanties que la vraie. Sert aux tests. */
export function createMemoryCommunity(): MemoryCommunity {
  const kept: FeedbackRecord[] = [];
  return {
    feedback: () => kept,
    addFeedback(record, limit) {
      const today = kept.filter(
        (other) => other.playerId === record.playerId && other.day === record.day,
      );
      if (today.length >= limit) return Promise.resolve(false);
      kept.push(record);
      return Promise.resolve(true);
    },
  };
}
