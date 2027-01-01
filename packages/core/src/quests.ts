/**
 * Quêtes du jour et coffres.
 * Chaque jour de saison, le joueur reçoit quelques quêtes tirées au hasard, plus un défi
 * facultatif. Le tirage dépend de la graine du joueur et du jour : il est différent pour
 * chacun et ne suit aucune rotation.
 */
import { BALANCE, CHEST_REWARDS, QUEST_IDS } from "@o27/data";
import type { ChestReward, QuestId } from "@o27/data";
import { earnChest } from "./chests";
import { earnHeroChests, taskHeroChests } from "./hero-chests";
import { aimAgain, allyToApproach } from "./quest-approach";
import { feasible, sameAsDrawn } from "./quest-feasible";
import { evolved, launchedBy, playfulProgress } from "./quest-gains";
import { productionRate } from "./stats";
import { createRng } from "./rng";
import type { Rng } from "./rng";
import { DAY_MS, HOUR_MS, MICRO } from "./types";
import type { DailyQuests, GameEvent, OrderErrorCode, PlayerState, Quest, Step } from "./types";
import { seasonDay } from "./unlock";

const LONG_TRIP = BALANCE.quests.longTripMinutes;

/** Quêtes dont l'objectif est une quantité de ressource (comptée en millionièmes d'unité). */
const AMOUNT_QUESTS: readonly QuestId[] = ["tapSugar", "bricksFromMap", "sugarFromMap"];

export function questIsAmount(id: QuestId): boolean {
  return AMOUNT_QUESTS.includes(id);
}

function seeded(seed: number, day: number, salt: number): Rng {
  const rng = createRng(
    (seed ^ Math.imul(day, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0,
  );
  rng.next();
  rng.next();
  return rng;
}

function pick<T>(pool: T[], rng: Rng): T | undefined {
  if (pool.length === 0) return undefined;
  const [picked] = pool.splice(rng.int(pool.length), 1);
  return picked;
}

function makeQuest(state: PlayerState, id: QuestId, rng: Rng): Quest | null {
  const data = BALANCE.quests.pool[id];
  const target = data.min + rng.int(data.max - data.min + 1);
  if (!feasible(state, id)) return null;
  const quest: Quest = {
    id,
    target: questIsAmount(id) ? target * MICRO : target,
    progress: 0,
    challenge: data.challenge,
    claimed: false,
  };
  if (id !== "nearAlly") return quest;
  const toward = allyToApproach(state, data.max);
  return toward === null ? null : { ...quest, toward };
}

/** Tire les quêtes d'un jour : jamais celles de la veille, tant qu'il en reste assez d'autres. */
export function drawQuests(state: PlayerState, day: number): DailyQuests {
  const yesterday = new Set((state.quests?.items ?? []).map((quest) => quest.id));
  const choose = (challenge: boolean, count: number): Quest[] => {
    const rng = seeded(state.seed, day, Number(challenge));
    const all = QUEST_IDS.filter((id) => BALANCE.quests.pool[id].challenge === challenge);
    const quests: Quest[] = [];
    for (const again of [false, true]) {
      const pool = all.filter((id) => yesterday.has(id) === again);
      while (quests.length < count) {
        const id = pick(pool, rng);
        if (id === undefined) break;
        const quest = makeQuest(state, id, rng);
        if (quest !== null && !sameAsDrawn(id, quests)) quests.push(quest);
      }
    }
    return quests;
  };
  return { day, items: [...choose(false, BALANCE.quests.perDay), ...choose(true, 1)] };
}

function welcomeQuests(state: PlayerState, day: number): DailyQuests {
  const drawn = drawQuests(state, day);
  const { id, target } = BALANCE.quests.first;
  if (state.heroes.arrival === 0 || drawn.items.some((quest) => quest.id === id)) return drawn;
  const welcome: Quest = { id, target, progress: 0, challenge: false, claimed: false };
  return { day, items: [welcome, ...drawn.items.slice(1)] };
}

/** Donne ses premières quêtes à un joueur qui vient d'y avoir droit. */
export function ensureQuests(state: PlayerState, at: number): PlayerState {
  if (state.quests !== null || state.tier < BALANCE.quests.tier) return state;
  return { ...state, quests: welcomeQuests(state, seasonDay(state, at)) };
}

/** Instant où les quêtes en cours laissent la place à celles du lendemain. */
export function questsRenewAt(state: Pick<PlayerState, "quests" | "seasonStart">): number {
  if (state.quests === null) return Number.POSITIVE_INFINITY;
  return state.seasonStart + state.quests.day * DAY_MS;
}

/** Les cellules d'un événement de naissance : une seule s'il a été écrit avant les lots. */
function bornIn(event: { readonly count?: number }): number {
  return event.count ?? 1;
}

type Idle =
  | "moveStarted"
  | "cellMoved"
  | "tutorialRewarded"
  | "pathChosen"
  | "attackTurnedBack"
  | "troopRankDone"
  | "heroChestOpened"
  | "heroGained"
  | "heroDoubled"
  | "heroStarred"
  | "heroDevoured"
  | "heroChestsEarned"
  | "troopSpliced"
  | "allianceSaid"
  | "evolutionStarted"
  | "evolutionUndone";
type QuestEvent = Exclude<GameEvent, { readonly type: Idle }>;

function forQuests(event: GameEvent): event is QuestEvent {
  const idle: readonly string[] = [
    "moveStarted",
    "cellMoved",
    "tutorialRewarded",
    "pathChosen",
    "attackTurnedBack",
    "troopRankDone",
    "heroChestOpened",
    "heroGained",
    "heroDoubled",
    "heroStarred",
    "heroDevoured",
    "heroChestsEarned",
    "troopSpliced",
    "allianceSaid",
    "evolutionStarted",
    "evolutionUndone",
  ] satisfies Idle[];
  return !idle.includes(event.type);
}

function lasted(event: { readonly tripMs?: number }, minutes: number): boolean {
  return Math.ceil((event.tripMs ?? 0) / 1000) >= minutes * 60;
}

/** De combien un événement fait avancer une quête. */
function gain(id: QuestId, event: QuestEvent): number {
  switch (event.type) {
    case "harvested":
      return id === "tapSugar" ? event.amount : 0;
    case "constructionDone":
      return id === "build" || id === "upgradeStore" ? 1 : 0;
    case "expeditionReturned": {
      if (event.cancelled) return 0;
      if (id === "expeditions" || id === "challengeExpeditions") return 1;
      if (id === "bricksFromMap") return event.resource === "bricks" ? event.gained : 0;
      if (id === "sugarFromMap") return event.resource === "sugar" ? event.gained : 0;
      return id === "farExpedition" && lasted(event, LONG_TRIP.harvest) ? 1 : 0;
    }
    case "migrated":
    case "rivalSpyFailed":
    case "constructionQueued":
    case "constructionUnqueued":
    case "evolutionDone":
    case "leagueReward":
    case "troopsStarved":
    case "allianceJoined":
    case "allianceDonated":
    case "alliesHelped":
    case "buildHelped":
    case "leaderVoted":
    case "warDeclared":
    case "peaceMade":
    case "allianceGift":
    case "allianceBought":
    case "leviathanStruck":
    case "leviathanRepelled":
    case "boostGained":
    case "boostUsed":
    case "chestEarned":
    case "rewardOpened":
    case "contestEnded":
    case "drillLearned":
    case "apexReached":
      return 0;
    case "troopBorn":
      return id === "trainCells" ? bornIn(event) : 0;
    case "huntResolved":
      return (id === "strikeWin" || id === "challengeStrikes") && event.won && event.struck ? 1 : 0;
    case "huntReturned": {
      if (event.cancelled || !event.won) return 0;
      if (id === "winHunts" || id === "challengeHunts") return 1;
      if (id === "cleanHunt" || id === "challengeCleanHunts") return event.losses === 0 ? 1 : 0;
      return id === "challengeFarHunt" && lasted(event, LONG_TRIP.hunt) ? 1 : 0;
    }
    case "genesChosen":
      return id === "mutate" ? event.genes.length : 0;
    case "constructionStarted":
    case "tierReached":
    case "expeditionSent":
    case "expeditionCancelled":
    case "huntSent":
    case "huntCancelled":
    case "chestOpened":
    case "raidSent":
    case "raidCancelled":
    case "raidBounced":
    case "escortSent":
    case "escortReturned":
    case "raidResolved":
    case "attackRepelled":
    case "attackSuffered":
      return 0;
    case "rivalSpied":
      return id === "spyRival" ? 1 : 0;
    case "raidReturned":
      return (id === "challengeRaid" || id === "challengeRaids") && event.won && !event.cancelled
        ? 1
        : 0;
  }
}

function after(state: PlayerState, quest: Quest, events: readonly GameEvent[]): Quest {
  if (quest.id === "startEvolution") return events.reduce(evolved, quest);
  let current = quest;
  for (const event of events) {
    current = aimAgain(state, current, event);
    const added = forQuests(event) ? gain(quest.id, event) : 0;
    const wanted = playfulProgress(state, current, event) ?? current.progress + added;
    const progress = Math.min(quest.target, Math.max(0, wanted));
    if (progress !== current.progress) current = { ...current, progress };
  }
  return current;
}

/** Fait avancer les quêtes du jour d'après ce qui vient de se passer. */
export function trackQuests(state: PlayerState, events: readonly GameEvent[]): PlayerState {
  const quests = state.quests;
  if (quests === null || events.length === 0) return state;
  const today = events.filter((event) => seasonDay(state, event.at) === quests.day);
  const items = quests.items.map((quest) => (quest.claimed ? quest : after(state, quest, today)));
  const changed = items.some((quest, index) => quest !== quests.items[index]);
  return changed ? { ...state, quests: { ...quests, items } } : state;
}

/**
 * Ce que vaut une récompense d'un coffre, en unités entières. Le sucre et les briques valent au
 * moins `BALANCE.chests.productionHours` heures de la production du joueur à l'ouverture
 * (ADR 0139) ; les protéines et l'énergie gardent leur quantité fixe.
 */
function rewardAmount(state: PlayerState, kind: ChestReward, fixed: number): number {
  if (kind !== "sugar" && kind !== "bricks") return fixed;
  const produced = productionRate(state, kind) * BALANCE.chests.productionHours * HOUR_MS;
  return Math.max(fixed, Math.floor(produced / MICRO));
}

/** Contenu d'un coffre, en unités entières : une récompense tirée au sort, deux pour un défi. */
function chestLoot(state: PlayerState, day: number, index: number, challenge: boolean) {
  const rng = seeded(state.seed, day, 100 + index);
  const table = challenge ? BALANCE.chests.challenge : BALANCE.chests.normal;
  const kinds: ChestReward[] = [...CHEST_REWARDS];
  const loot: Partial<Record<ChestReward, number>> = {};
  for (let draw = 0; draw < (challenge ? BALANCE.chests.challengeDraws : 1); draw++) {
    const kind = pick(kinds, rng);
    if (kind !== undefined) loot[kind] = rewardAmount(state, kind, table[kind]);
  }
  return loot;
}

export function questReady(quest: Quest): boolean {
  return !quest.claimed && quest.progress >= quest.target;
}

/** Les tâches du jour : les quêtes qui ne sont pas des défis (ADR 0135). */
function tasks(items: readonly Quest[]): readonly Quest[] {
  return items.filter((quest) => !quest.challenge);
}

/** Des coffres de héros gagnés, dont `bonus` coffres de plus des tâches du jour. */
interface HeroChests {
  readonly count: number;
  readonly bonus: number;
}

/**
 * Les coffres de héros d'une tâche ouverte (ADR 0135) : un par tâche, et un de plus quand c'est
 * la dernière des tâches du jour. Un défi n'en donne pas.
 */
function heroChestsOnClaim(items: readonly Quest[], index: number): HeroChests {
  if (items[index]?.challenge !== false) return { count: 0, bonus: 0 };
  return taskHeroChests(
    1,
    tasks(items).every((quest) => quest.claimed),
  );
}

/**
 * Les coffres de héros des tâches finies mais pas ouvertes avant minuit : rien n'est perdu, le
 * coffre de plus non plus si toutes étaient faites.
 */
function heroChestsAtMidnight(items: readonly Quest[]): HeroChests {
  const pending = tasks(items).filter(questReady);
  const allDone = tasks(items).every((quest) => quest.claimed || quest.progress >= quest.target);
  if (pending.length === 0) return { count: 0, bonus: 0 };
  return taskHeroChests(pending.length, allDone);
}

function keptUndo({ undo }: PlayerState, quest: Quest): PlayerState["undo"] {
  return undo?.target === "research" && launchedBy(quest, undo.what, undo.level) ? null : undo;
}

/**
 * Ouvre le coffre d'une quête terminée. Un coffre est un cadeau : son contenu entre même si
 * la réserve ou la jauge est pleine.
 */
export function openChest(state: PlayerState, index: number, at: number): Step {
  const quests = state.quests;
  const quest = quests?.items[index];
  if (quests === null || quest === undefined) return { state, events: [] };
  const loot = chestLoot(state, quests.day, index, quest.challenge);
  const items = quests.items.map((entry, i) => (i === index ? { ...entry, claimed: true } : entry));
  const earned = heroChestsOnClaim(items, index);
  const heroes = earnHeroChests(state, earned.count, at, earned.bonus);
  return {
    state: {
      ...heroes.state,
      undo: keptUndo(state, quest),
      quests: { ...quests, items },
      energy: state.energy + (loot.energy ?? 0),
      resources: {
        sugar: state.resources.sugar + (loot.sugar ?? 0) * MICRO,
        bricks: state.resources.bricks + (loot.bricks ?? 0) * MICRO,
        proteins: state.resources.proteins + (loot.proteins ?? 0) * MICRO,
      },
    },
    events: [
      { type: "chestOpened", at, index, challenge: quest.challenge, loot },
      ...heroes.events,
    ],
  };
}

/** L'ordre d'ouvrir le coffre d'une quête du jour : elle doit être finie, et pas encore ouverte. */
export function claimQuest(
  state: PlayerState,
  index: number,
): Step | { readonly error: OrderErrorCode } {
  const quest = state.quests?.items[index];
  if (quest === undefined) return { error: "noQuest" };
  if (quest.claimed) return { error: "alreadyClaimed" };
  if (!questReady(quest)) return { error: "questNotDone" };
  return openChest(state, index, state.now);
}

/**
 * Minuit de saison : les coffres gagnés mais pas encore ouverts sont mis de côté (rien n'est
 * perdu, et le joueur garde le plaisir de les ouvrir), puis de nouvelles quêtes sont tirées.
 */
export function renewQuests(state: PlayerState, at: number): Step {
  let current = state;
  const events: GameEvent[] = [];
  const quests = state.quests;
  (quests?.items ?? []).forEach((quest, index) => {
    if (quests === null || !questReady(quest)) return;
    const loot = chestLoot(state, quests.day, index, quest.challenge);
    const step = earnChest(current, {
      kind: quest.challenge ? "challenge" : "quest",
      at,
      level: 0,
      sugar: (loot.sugar ?? 0) * MICRO,
      bricks: (loot.bricks ?? 0) * MICRO,
      proteins: (loot.proteins ?? 0) * MICRO,
      energy: loot.energy ?? 0,
      boosts: 0,
    });
    current = { ...step.state, undo: keptUndo(step.state, quest) };
    events.push(...step.events);
  });
  const earned = heroChestsAtMidnight(quests?.items ?? []);
  const heroes = earnHeroChests(current, earned.count, at, earned.bonus);
  return {
    state: { ...heroes.state, quests: drawQuests(heroes.state, seasonDay(current, at)) },
    events: [...events, ...heroes.events],
  };
}

interface Said {
  readonly hello: boolean;
  readonly emoji: boolean;
}

export function awaitsWords(state: PlayerState, said: Said, at: number): boolean {
  const { quests } = state;
  if (state.alliance === null || quests === null) return false;
  if (seasonDay(state, at) !== quests.day) return true;
  return quests.items.some(
    ({ id, progress, target }) =>
      progress < target &&
      ((id === "sayHello" && said.hello) || (id === "sendEmoji" && said.emoji)),
  );
}

export function allianceSaid(state: PlayerState, said: Said): Step {
  if (state.alliance === null) return { state, events: [] };
  const events: GameEvent[] = [{ type: "allianceSaid", at: state.now, ...said }];
  return { state: trackQuests(state, events), events };
}
