/**
 * Le cœur du serveur : recevoir un ordre, avancer le temps, appliquer la règle, enregistrer.
 * Aucune règle de jeu ici, tout passe par `core`. Aucun accès direct à la base non plus :
 * la base est derrière `Repository`, ce qui permet de tester sans Supabase.
 */
import {
  advance,
  allianceSaid,
  awaitsWords,
  applyOrder,
  createPlayer,
  deserializeState,
  friendCell,
  needsWorldPlace,
  seasonDay,
  seasonEndOf,
  seasonEndsAt,
  serializeState,
  settleNewborn,
  stampPresence,
  summarizeAbsence,
  welcomeInvitee,
  withApexTitle,
  withCrowd,
} from "@o27/core";
import type {
  AbsenceSummary,
  ApexTitle,
  Crowd,
  GameEvent,
  OrderErrorCode,
  OrganelleNeed,
  PlayerState,
  Step,
} from "@o27/core";
import { OrderRequestSchema } from "@o27/data";
import type { FriendArrival, Order } from "@o27/data";
import { arrivalOf, takeBirthSeat } from "./friends";
import type { FriendDeps, FriendSeat } from "./friends";
import { FightWaits, afterCommit, contextFor, settleDue } from "./war";
import type { OnWritten, OrderContext, WarRepository } from "./war";
import { recordPolitics } from "./politics";
import type { PoliticsRepository } from "./politics";

/** Ce qu'un ordre a donné. Enregistré tel quel : le rejouer renvoie la même chose. */
export type Outcome =
  | { readonly ok: true; readonly events: readonly GameEvent[] }
  | {
      readonly ok: false;
      readonly error: OrderErrorCode;
      /** Le bâtiment et le niveau qui manquent, pour que l’écran dise le chemin (ADR 0104). */
      readonly missing?: readonly OrganelleNeed[];
    };

export interface StoredPlayer {
  /** État sérialisé par `core`. */
  readonly state: string;
  /** Numéro de version : augmente de 1 à chaque écriture. */
  readonly version: number;
}

export interface Commit {
  readonly playerId: string;
  /** Version lue avant le calcul ; 0 pour un joueur qui n'existe pas encore. */
  readonly expectedVersion: number;
  readonly state: string;
  readonly order: { readonly id: string; readonly outcome: Outcome } | null;
  readonly friendChests?: number;
}

export interface Repository {
  readonly load: (playerId: string) => Promise<StoredPlayer | null>;
  readonly loadMany: (playerIds: readonly string[]) => Promise<ReadonlyMap<string, StoredPlayer>>;
  readonly findOutcome: (playerId: string, orderId: string) => Promise<Outcome | null>;
  /**
   * Écrit l'état et l'ordre d'un seul coup. Renvoie `false`, sans rien écrire, si la
   * version a changé entre-temps (un autre ordre du même joueur est passé avant).
   */
  readonly commit: (change: Commit) => Promise<boolean>;
  /** Donne la prochaine place libre dans la goutte de la saison. Jamais deux fois la même. */
  readonly nextSlot: () => Promise<number>;
}

export interface ServerDeps extends Pick<
  FriendDeps,
  "friends" | "crowdOfWorld" | "onFriendsCounted"
> {
  readonly repo: Repository;
  /** L'heure du serveur. Celle du client n'est jamais lue. */
  readonly clock: () => number;
  readonly newSeed: () => number;
  /** Début de la saison en cours, en millisecondes. */
  readonly seasonStart: number;
  /** Graine de la goutte : la même pour tous les joueurs de la saison. */
  readonly worldSeed: number;
  /**
   * Les vitrines des humains de la saison (monde partagé). Sans elle, l'océan n'a que des
   * organismes simulés.
   */
  readonly crowd?: (must?: boolean) => Promise<Crowd>;
  readonly apexTitle?: (playerId: string) => Promise<ApexTitle | null>;
  /** La file des combats entre humains. Sans elle, on n'attaque ni n'espionne un humain. */
  readonly war?: WarRepository;
  /** Chefs, votes et guerres des bannières. Sans elle, rien n'est gardé. */
  readonly politics?: PoliticsRepository;
  /** Où écrire une panne qui ne doit pas arrêter le jeu (le journal du serveur). */
  readonly log?: (error: unknown) => void;
  readonly onCatchUp?: (events: readonly GameEvent[]) => void;
  readonly onAccepted?: (before: PlayerState, after: PlayerState) => void;
  readonly onKept?: (before: PlayerState, after: PlayerState) => void;
  readonly onWritten?: OnWritten;
  readonly onFriendBorn?: (born: PlayerState, arrival: FriendArrival) => void;
}

export type OrderReply =
  | {
      readonly status: "done";
      readonly outcome: Outcome;
      readonly state: PlayerState;
      /** Ordre déjà traité : on renvoie le premier résultat, sans rien refaire ni renoter. */
      readonly replayed?: true;
    }
  /** La demande n'a pas la forme attendue. */
  | { readonly status: "invalid" }
  /** La saison n'a pas commencé, ou elle est fermée (R-139). */
  | { readonly status: "closed" }
  /** Trop d'ordres en même temps pour ce joueur : le client réessaie. */
  | { readonly status: "busy" };

export type StateReply =
  | {
      readonly status: "done";
      readonly state: PlayerState;
      readonly absence: AbsenceSummary;
      readonly created: boolean;
      readonly friend?: FriendArrival;
    }
  | { readonly status: "closed" }
  | { readonly status: "busy" };

const MAX_ATTEMPTS = 4;

interface Loaded {
  readonly state: PlayerState;
  readonly version: number;
  readonly seat?: FriendSeat | null;
  readonly friend?: FriendArrival | null;
}

interface Visit {
  readonly friendCode: string | null;
}

const meetsMidnight = (state: PlayerState, now: number): boolean =>
  now < seasonEndsAt(state) && seasonDay(state, now) > seasonDay(state, state.now);

/** La partie du joueur ; `null` pour un nouveau venu dans une saison déjà fermée. */
async function loadOrCreate(
  deps: ServerDeps,
  playerId: string,
  now: number,
  visit: Visit | null,
): Promise<Loaded | null> {
  const loaded = await loadOrCreateAlone(deps, playerId, now, visit?.friendCode ?? null);
  if (loaded === null) return null;
  const born = loaded.version === 0;
  const unread = loaded.state.apexTitle === null && now < seasonEndsAt(loaded.state);
  const [crowd, title] = await Promise.all([
    deps.crowd?.(meetsMidnight(loaded.state, now)),
    unread && (visit !== null || born) ? deps.apexTitle?.(playerId) : null,
  ]);
  const titled = title ? withApexTitle(loaded.state, title) : loaded.state;
  if (born) return settleIn(titled, loaded.seat ?? null, crowd);
  // Le moteur calcule avec les autres humains : classements, concours, océan.
  return { ...loaded, state: crowd === undefined ? titled : withCrowd(titled, crowd) };
}

function settleIn(born: PlayerState, seat: FriendSeat | null, crowd: Crowd | undefined): Loaded {
  const hostSlot = seat?.hostSlot ?? null;
  const seen = crowd === undefined ? born : withCrowd(born, crowd);
  const beside = hostSlot === null ? undefined : friendCell(seen, hostSlot);
  const state = crowd === undefined ? seen : settleNewborn(seen, beside);
  return { state, version: 0, friend: seat === null ? null : arrivalOf(state, seat) };
}

async function loadOrCreateAlone(
  deps: ServerDeps,
  playerId: string,
  now: number,
  friendCode: string | null,
): Promise<Loaded | null> {
  const stored = await deps.repo.load(playerId);
  if (stored !== null) {
    // Une partie d'avant la carte reçoit sa place dans la goutte à sa première relecture.
    const world = needsWorldPlace(stored.state)
      ? { worldSeed: deps.worldSeed, slot: await deps.repo.nextSlot() }
      : undefined;
    return { state: deserializeState(stored.state, world), version: stored.version };
  }
  // Personne n'entre dans une saison fermée : ni partie neuve, ni place prise.
  if (now >= seasonEndOf(deps.seasonStart)) return null;
  const seat = await takeBirthSeat(deps, friendCode, now);
  const world = { worldSeed: deps.worldSeed, slot: seat?.slot ?? (await deps.repo.nextSlot()) };
  const born = createPlayer(deps.newSeed(), deps.seasonStart, now, world);
  const invited = (seat?.arrival ?? null) !== null;
  return { state: invited ? welcomeInvitee(born) : born, version: 0, seat };
}

async function settleFirst(deps: ServerDeps, playerId: string): Promise<void> {
  // Après la fermeture, aucun combat n'est plus joué : celui dû plus tard ne l'est jamais.
  const until = Math.min(deps.clock(), seasonEndOf(deps.seasonStart));
  try {
    await settleDue(deps, playerId, until);
  } catch (error) {
    if (error instanceof FightWaits) throw error;
    deps.log?.(error);
  }
}

async function follow(
  deps: ServerDeps,
  playerId: string,
  state: PlayerState,
  events: readonly GameEvent[],
  targetId: string | null,
): Promise<void> {
  try {
    await afterCommit(deps.war, playerId, state, events, targetId);
    await recordPolitics(deps.politics, playerId, events);
  } catch (error) {
    deps.log?.(error);
  }
}

function tellBirth(deps: ServerDeps, { friend = null }: Loaded, born: PlayerState): void {
  if (friend !== null) deps.onFriendBorn?.(born, friend);
}

async function readContext(
  deps: ServerDeps,
  state: PlayerState,
  order: Order,
  playerId: string,
): Promise<OrderContext> {
  if (order.type !== "takeFriendChests") return contextFor(deps, state, order, playerId);
  return { context: { friendChests: (await deps.friends?.chestsToTake()) ?? 0 }, targetId: null };
}

function tell(deps: ServerDeps, accepted: boolean, step: Step, after: PlayerState): void {
  if (accepted) deps.onAccepted?.(step.state, after);
  else if (step.events.length > 0) deps.onCatchUp?.(step.events);
}

/** Applique un ordre pour un joueur déjà identifié. `body` vient du client : rien n'y est sûr. */
export async function handleOrder(
  deps: ServerDeps,
  playerId: string,
  body: unknown,
): Promise<OrderReply> {
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success) return { status: "invalid" };
  const { orderId, order } = parsed.data;
  await settleFirst(deps, playerId);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const clock = deps.clock();
    if (clock < deps.seasonStart) return { status: "closed" };
    const loaded = await loadOrCreate(deps, playerId, clock, null);
    if (loaded === null) return { status: "closed" };

    const already = await deps.repo.findOutcome(playerId, orderId);
    if (already !== null) {
      return { status: "done", outcome: already, state: loaded.state, replayed: true };
    }

    // L'horloge du serveur peut reculer d'un rien ; le jeu, jamais.
    const now = Math.max(clock, loaded.state.now);
    // La saison fermée, plus aucun ordre (R-139) ; un ordre déjà traité se rejoue, plus haut.
    if (now >= seasonEndsAt(loaded.state)) return { status: "closed" };
    const step = advance(loaded.state, now);
    // Contre un autre humain : sa vraie partie, ou l'attaque visée, lues par le serveur.
    const aimed = await readContext(deps, step.state, order, playerId);
    const result = applyOrder(step.state, order, now, aimed.context);
    // Accepté ou refusé, l'ordre dit que le joueur était là : son bilan repartira d'ici.
    const kept = result.ok ? result.state : step.state;
    const state = stampPresence(kept, kept.now);
    const outcome: Outcome = result.ok
      ? { ok: true, events: [...step.events, ...result.events] }
      : { ok: false, error: result.error, ...(result.missing ? { missing: result.missing } : {}) };

    const written = await deps.repo.commit({
      playerId,
      expectedVersion: loaded.version,
      state: serializeState(state),
      order: { id: orderId, outcome },
      friendChests: result.ok ? (aimed.context?.friendChests ?? 0) : 0,
    });
    if (written) {
      await follow(deps, playerId, state, result.ok ? result.events : [], aimed.targetId);
      tell(deps, result.ok, step, state);
      tellBirth(deps, loaded, state);
      deps.onKept?.(loaded.state, state);
      deps.onWritten?.(playerId, loaded.state, state);
      return { status: "done", outcome, state };
    }
  }
  return { status: "busy" };
}

export async function handleSaid(
  deps: ServerDeps,
  playerId: string,
  said: Parameters<typeof allianceSaid>[1],
): Promise<boolean> {
  if (deps.clock() >= seasonEndOf(deps.seasonStart)) return false;
  const stored = await deps.repo.load(playerId);
  if (stored === null) return false;
  if (!awaitsWords(deserializeState(stored.state), said, deps.clock())) return false;
  await settleFirst(deps, playerId);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const loaded = await loadOrCreate(deps, playerId, deps.clock(), null);
    if (loaded === null || loaded.version === 0) return false;
    const now = Math.max(deps.clock(), loaded.state.now);
    if (now >= seasonEndsAt(loaded.state)) return false;
    const step = advance(loaded.state, now);
    const { state } = allianceSaid(step.state, said);
    if (state.quests === loaded.state.quests) return false;
    const written = await deps.repo.commit({
      playerId,
      expectedVersion: loaded.version,
      state: serializeState(state),
      order: null,
    });
    if (!written) continue;
    await follow(deps, playerId, state, [], null);
    if (step.events.length > 0) deps.onCatchUp?.(step.events);
    deps.onKept?.(loaded.state, state);
    deps.onWritten?.(playerId, loaded.state, state);
    return state.quests !== step.state.quests;
  }
  return false;
}

/** Renvoie l'état à jour. Crée le joueur à sa première visite. */
export async function handleState(
  deps: ServerDeps,
  playerId: string,
  friendCode: string | null = null,
): Promise<StateReply> {
  await settleFirst(deps, playerId);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const clock = deps.clock();
    if (clock < deps.seasonStart) return { status: "closed" };
    const loaded = await loadOrCreate(deps, playerId, clock, { friendCode });
    if (loaded === null) return { status: "closed" };
    // Après la fermeture, le moteur rend la partie figée à la fin, à chaque visite.
    const now = Math.max(clock, loaded.state.now);
    const step = advance(loaded.state, now);
    // Le bilan part de la dernière présence du joueur (un combat a pu écrire sa partie depuis),
    // puis la visite la repose : un bilan vu ne se raconte pas deux fois, même ailleurs.
    const absence = summarizeAbsence(step.state, loaded.state);
    // À l'heure de la partie : après la fermeture, elle reste figée à la fin, visite après visite.
    const state = stampPresence(step.state, step.state.now);

    const written = await deps.repo.commit({
      playerId,
      expectedVersion: loaded.version,
      state: serializeState(state),
      order: null,
    });
    if (written) {
      await follow(deps, playerId, state, [], null);
      if (step.events.length > 0) deps.onCatchUp?.(step.events);
      tellBirth(deps, loaded, state);
      deps.onKept?.(loaded.state, state);
      deps.onWritten?.(playerId, loaded.state, state);
      const friend = loaded.friend ?? null;
      const created = loaded.version === 0;
      return { status: "done", state, absence, created, ...(friend === null ? {} : { friend }) };
    }
  }
  return { status: "busy" };
}
