/**
 * Les combats entre humains, côté serveur (monde partagé, étape 3).
 *
 * - Avant un ordre qui touche un autre humain (espionner, attaquer, renforcer), le serveur lit
 *   ce que l'appareil ne sait pas : la vraie partie de la cible, ou l'attaque visée.
 * - Après chaque écriture, la file des attaques et des renforts suit la partie du joueur
 *   (une attaque partie, rappelée ; des renforts en route). Rejouable sans risque.
 * - À chaque visite de n'importe quel joueur, les attaques arrivées à l'heure du combat sont
 *   jouées par `core` (`resolveDuel`) et écrites d'un seul coup dans toutes les parties.
 * Aucune règle ici : tout le combat est dans `core`.
 */
import {
  amongFriends,
  chosenPaths,
  deserializeState,
  withCrowd,
  humansBySlot,
  resolveDuel,
  serializeState,
  shownName,
  slotOf,
  sortiesOf,
  withoutFoeAt,
} from "@o27/core";
import type {
  Battle,
  Crowd,
  DuelSummary,
  FoePaths,
  GameEvent,
  FriendChestContext,
  MoveContext,
  PlayerState,
  VersusContext,
} from "@o27/core";
import type { BannerId, Order, TroopId } from "@o27/data";

interface Stored {
  readonly state: string;
  readonly version: number;
}

/** Ce que la file lit des parties : la base des joueurs (`Repository` de service.ts). */
interface PlayerStore {
  readonly load: (playerId: string) => Promise<Stored | null>;
  readonly loadMany: (playerIds: readonly string[]) => Promise<ReadonlyMap<string, Stored>>;
}

/** Une attaque de la file, arrivée (ou non) à l'heure du combat. */
export interface AttackRow {
  readonly id: string;
  readonly attacker: string;
  readonly defender: string;
  readonly resolveAt: number;
  readonly friends: boolean;
}

/** Ce que la file garde d'une attaque, tiré de la partie de l'attaquant. */
export interface RaidRecord {
  readonly attacker: string;
  readonly attackerSlot: number;
  readonly attackerName: string;
  readonly attackerBanner: BannerId | null;
  readonly defenderSlot: number;
  readonly defenderName: string;
  readonly defenderBanner: BannerId | null;
  readonly party: Readonly<Record<TroopId, number>>;
  readonly startedAt: number;
  readonly arrivesAt: number;
  readonly resolveAt: number;
  /** Rappelée avant le combat. */
  readonly cancelled: boolean;
}

export interface EscortRecord {
  readonly helper: string;
  readonly helperName: string;
  readonly attack: string;
  readonly slot: number;
  readonly party: Readonly<Record<TroopId, number>>;
  readonly arrivesAt: number;
}

export interface SpyRecord {
  readonly spy: string;
  readonly spySlot: number;
  readonly spyName: string;
  readonly spyBanner: BannerId | null;
  readonly target: string;
  readonly targetSlot: number;
  readonly targetName: string;
  readonly targetBanner: BannerId | null;
  readonly success: boolean;
  readonly at: number;
}

/**
 * Le résumé d'un duel tel que la base le garde : avec les branches des 27 chemins des deux camps,
 * pour compter les victoires entre branches (règle C-17). Une ligne d'avant n'en a pas.
 */
export type SettledDuel = DuelSummary & {
  readonly paths: { readonly attacker: FoePaths; readonly defender: FoePaths };
};

/** Le résumé à garder, avec les branches des deux camps à l'heure du combat. */
export function settledDuel(
  summary: DuelSummary | null,
  attacker: PlayerState,
  defender: PlayerState,
): SettledDuel | null {
  if (summary === null) return null;
  return {
    ...summary,
    paths: { attacker: chosenPaths(attacker), defender: chosenPaths(defender) },
  };
}

export interface Settlement {
  readonly attack: string;
  /** Les parties à écrire d'un seul coup ; si une version a bougé, rien n'est écrit. */
  readonly writes: readonly {
    readonly playerId: string;
    readonly expectedVersion: number;
    readonly state: string;
  }[];
  /** `null` : l'attaque n'existe plus chez l'attaquant ; elle est close sans combat. */
  readonly summary: SettledDuel | null;
  /** Le détail du combat, vu de l'attaquant, pour le fil d'alliance. */
  readonly battle: Battle | null;
}

export type OnWritten = (playerId: string, before: PlayerState, after: PlayerState) => void;

export interface SettleDeps {
  readonly repo: PlayerStore;
  readonly war?: WarRepository;
  readonly crowd?: (must?: boolean) => Promise<Crowd>;
  readonly log?: (error: unknown) => void;
  readonly onCatchUp?: (events: readonly GameEvent[]) => void;
  readonly onWritten?: OnWritten;
}

export interface WarRepository {
  /** Le joueur qui tient cette place dans l'océan de la saison ; `null` si personne. */
  readonly ownerOf: (slot: number) => Promise<string | null>;
  readonly syncRaids: (attacker: string, records: readonly RaidRecord[]) => Promise<void>;
  readonly syncEscort: (record: EscortRecord) => Promise<void>;
  /** Une attaque d'un autre joueur vise celui-ci et attend encore son combat (R-141). */
  readonly underAttack: (playerId: string) => Promise<boolean>;
  /** L'attaque visée par des renforts, si elle attend encore son combat. */
  readonly findAttack: (
    id: string,
  ) => Promise<{ readonly slot: number; readonly resolveAt: number } | null>;
  /** Les attaques arrivées à l'heure du combat ; celles du joueur d'abord, chaque cible à son tour. */
  readonly dueAttacks: (now: number, playerId: string, limit: number) => Promise<AttackRow[]>;
  /** Les joueurs qui ont envoyé des renforts pour cette attaque. */
  readonly escortsOf: (attack: string) => Promise<string[]>;
  /** Écrit le combat : toutes les parties et l'attaque close, ou rien. */
  readonly settle: (settlement: Settlement) => Promise<boolean>;
  readonly recordSpy: (record: SpyRecord) => Promise<void>;
}

const SETTLE_READ = 10;
const SETTLE_FOR_OTHERS = 3;
const SETTLE_ATTEMPTS = 3;

interface Loaded {
  readonly state: PlayerState;
  readonly version: number;
}

function readPlayer(text: string, crowd?: Crowd): PlayerState {
  const state = deserializeState(text);
  return crowd === undefined ? state : withCrowd(state, crowd);
}

/** Joue une attaque arrivée à l'heure du combat. */
async function settleOne(
  { repo, onWritten }: Pick<SettleDeps, "repo" | "onWritten">,
  war: WarRepository,
  row: AttackRow,
  crowd?: Crowd,
): Promise<readonly GameEvent[]> {
  for (let attempt = 0; attempt < SETTLE_ATTEMPTS; attempt += 1) {
    if (attempt > 0 && (await war.findAttack(row.id)) === null) return [];
    const helperIds = (await war.escortsOf(row.id)).filter(
      (id) => id !== row.attacker && id !== row.defender,
    );
    const stored = await repo.loadMany([row.attacker, row.defender, ...helperIds]);
    const read = (id: string): readonly { readonly id: string; readonly loaded: Loaded }[] => {
      const found = stored.get(id);
      if (found === undefined) return [];
      return [{ id, loaded: { state: readPlayer(found.state, crowd), version: found.version } }];
    };
    const attacker = read(row.attacker)[0]?.loaded;
    const defender = read(row.defender)[0]?.loaded;
    const helpers = helperIds.flatMap(read);
    if (attacker === undefined || defender === undefined) {
      // Un compte supprimé entre-temps : l'attaque est close, sans combat.
      await war.settle({ attack: row.id, writes: [], summary: null, battle: null });
      return [];
    }
    const result = resolveDuel({
      attack: row.id,
      attacker: row.friends
        ? amongFriends(attacker.state, defender.state.slot, row.resolveAt)
        : attacker.state,
      defender: defender.state,
      helpers: helpers.map((entry) => entry.loaded.state),
      resolveAt: row.resolveAt,
    });
    const writes = [
      {
        playerId: row.attacker,
        expectedVersion: attacker.version,
        state: serializeState(result.attacker.state),
      },
      {
        playerId: row.defender,
        expectedVersion: defender.version,
        state: serializeState(result.defender.state),
      },
      ...helpers.map((entry, index) => ({
        playerId: entry.id,
        expectedVersion: entry.loaded.version,
        state: serializeState(result.helpers[index]?.state ?? entry.loaded.state),
      })),
    ].sort((one, other) => (one.playerId < other.playerId ? -1 : 1));
    // Le fil d'alliance raconte le combat sans la case de la cible (ADR 0063).
    const battle = result.battle === null ? null : withoutFoeAt(result.battle);
    const summary = settledDuel(result.summary, attacker.state, defender.state);
    if (await war.settle({ attack: row.id, writes, summary, battle })) {
      onWritten?.(row.attacker, attacker.state, result.attacker.state);
      onWritten?.(row.defender, defender.state, result.defender.state);
      helpers.forEach(({ id, loaded }, index) => {
        onWritten?.(id, loaded.state, result.helpers[index]?.state ?? loaded.state);
      });
      return [result.attacker, result.defender, ...result.helpers].flatMap((step) => step.events);
    }
  }
  return [];
}

export class FightWaits extends Error {
  constructor(cause: unknown) {
    super("Un combat du joueur attend la foule", { cause });
    this.name = "FightWaits";
  }
}

async function helpsInFight(
  repo: PlayerStore,
  war: WarRepository,
  playerId: string,
  now: number,
): Promise<boolean> {
  const stored = await repo.load(playerId);
  const escort = stored === null ? null : deserializeState(stored.state).escort;
  if (escort?.returnsAt !== null) return false;
  const awaited = await war.findAttack(escort.attack);
  return awaited !== null && awaited.resolveAt <= now;
}

async function crowdForFights(
  deps: SettleDeps,
  waits: () => Promise<boolean>,
): Promise<Crowd | undefined> {
  try {
    return await deps.crowd?.(true);
  } catch (error) {
    const waiting = await waits().catch((unread: unknown) => {
      deps.log?.(unread);
      return true;
    });
    if (waiting) throw new FightWaits(error);
    throw error;
  }
}

export async function settleDue(deps: SettleDeps, playerId: string, now: number): Promise<void> {
  const { repo, war } = deps;
  if (war === undefined) return;
  const due = await war.dueAttacks(now, playerId, SETTLE_READ);
  if (due.length === 0) return;
  const lastMine = due
    .map((row) => row.attacker === playerId || row.defender === playerId)
    .lastIndexOf(true);
  const known = await crowdForFights(
    deps,
    async () => lastMine >= 0 || (await helpsInFight(repo, war, playerId, now)),
  );
  const duels: GameEvent[] = [];
  for (const row of due.slice(0, lastMine + 1 + SETTLE_FOR_OTHERS)) {
    try {
      duels.push(...(await settleOne(deps, war, row, known)));
    } catch (error) {
      deps.log?.(error);
    }
  }
  if (duels.length > 0) deps.onCatchUp?.(duels);
}

/** L'humain visé par un ordre d'espionnage ou d'attaque, s'il y en a un. */
function humanAimed(state: PlayerState, order: Order): number | null {
  if (order.type !== "spyRival" && order.type !== "sendRaid") return null;
  const slot = slotOf(order.rival);
  if (slot === null || !humansBySlot(state).has(slot)) return null;
  return slot;
}

export interface OrderContext {
  readonly context: (VersusContext & MoveContext & FriendChestContext) | undefined;
  /** Le joueur visé, quand l'ordre touche un autre humain. */
  readonly targetId: string | null;
}

interface ContextDeps {
  readonly repo: PlayerStore;
  readonly war?: WarRepository;
  readonly log?: (error: unknown) => void;
}

function readTarget(
  text: string,
  crowd: Crowd | undefined,
  log: ContextDeps["log"],
): PlayerState | null {
  try {
    return readPlayer(text, crowd);
  } catch (error) {
    log?.(error);
    return null;
  }
}

/** Ce que le moteur doit savoir en plus pour juger cet ordre. */
export async function contextFor(
  { repo, war, log }: ContextDeps,
  state: PlayerState,
  order: Order,
  playerId: string,
): Promise<OrderContext> {
  if (war === undefined) return { context: undefined, targetId: null };
  // Un déplacement : le joueur est-il attaqué ? Seule la file le sait (R-141).
  if (order.type === "moveCell" || order.type === "descend") {
    return { context: { underAttack: await war.underAttack(playerId) }, targetId: null };
  }
  if (order.type === "reinforceAlly") {
    const found = await war.findAttack(order.attack);
    return {
      context: { attack: found === null ? null : { id: order.attack, ...found } },
      targetId: null,
    };
  }
  const slot = humanAimed(state, order);
  if (slot === null) return { context: undefined, targetId: null };
  const owner = await war.ownerOf(slot);
  if (owner === null) return { context: undefined, targetId: null };
  const stored = await repo.load(owner);
  if (stored === null) return { context: undefined, targetId: null };
  const opponent = readTarget(stored.state, state.crowd, log);
  return { context: { opponent }, targetId: opponent === null ? null : owner };
}

function raidRecords(state: PlayerState, playerId: string): readonly RaidRecord[] {
  return sortiesOf(state, "raid").flatMap((raid) => {
    if (raid.versus === undefined || raid.outcome !== null) return [];
    const card = humansBySlot(state).get(raid.versus);
    return {
      attacker: playerId,
      attackerSlot: state.slot,
      attackerName: shownName(state),
      attackerBanner: state.alliance?.banner ?? null,
      defenderSlot: raid.versus,
      defenderName: card?.name ?? "",
      defenderBanner: card?.banner ?? null,
      party: raid.party,
      startedAt: raid.startedAt,
      arrivesAt: raid.arrivesAt,
      resolveAt: raid.resolveAt,
      cancelled: raid.cancelled,
    };
  });
}

export async function afterCommit(
  war: WarRepository | undefined,
  playerId: string,
  state: PlayerState,
  events: readonly GameEvent[],
  targetId: string | null,
): Promise<void> {
  if (war === undefined) return;
  const me = shownName(state);
  const banner = state.alliance?.banner ?? null;
  const raids = raidRecords(state, playerId);
  if (raids.length > 0) await war.syncRaids(playerId, raids);
  const escort = state.escort;
  if (escort !== null && escort.returnsAt === null) {
    await war.syncEscort({
      helper: playerId,
      helperName: me,
      attack: escort.attack,
      slot: escort.slot,
      party: escort.party,
      arrivesAt: escort.arrivesAt,
    });
  }
  if (targetId === null) return;
  for (const event of events) {
    if (event.type !== "rivalSpied" && event.type !== "rivalSpyFailed") continue;
    const slot = slotOf(event.rival);
    const card = slot === null ? undefined : humansBySlot(state).get(slot);
    if (slot === null || card === undefined) continue;
    await war.recordSpy({
      spy: playerId,
      spySlot: state.slot,
      spyName: me,
      spyBanner: banner,
      target: targetId,
      targetSlot: slot,
      targetName: card.name,
      targetBanner: card.banner,
      success: event.type === "rivalSpied",
      at: event.at,
    });
  }
}
