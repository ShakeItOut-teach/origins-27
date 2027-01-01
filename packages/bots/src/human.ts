/**
 * Un joueur au rythme humain : il se connecte quelques fois par jour, quelques minutes à chaque
 * fois, et joue comme quelqu'un qui a bien compris le jeu. Il sert à voir ce que donne une
 * saison entière : à quel jour la cellule est finie, quand il n'y a plus rien à faire, où en
 * est l'armée quand chaque palier s'ouvre.
 */
import {
  APEX_ORGANELLES,
  advance,
  allianceToday,
  plannedLevel,
  queueHasRoom,
  apexOffer,
  organelleOpen,
  allianceView,
  applyOrder,
  canTrain,
  capacity,
  createPlayer,
  donationCost,
  donationsPerDay,
  foePower,
  harvestRoom,
  helpRequests,
  levelCost,
  maxLevelOf,
  nucleusCap,
  migrateOffer,
  oceanPredators,
  placeOffer,
  playerCell,
  predatorOffer,
  preyOffer,
  researchOffer,
  stampPresence,
  techLevel,
  troopShown,
  cellDistance,
  visiblePlaces,
  visiblePrey,
  winChance,
} from "@o27/core";
import type { GameEvent, OrderResult, OrganelleNeed, PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, BALANCE, EVOLUTION_IDS, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import {
  affordable,
  boostTarget,
  buildPriority,
  noMilestones,
  nucleusLack,
  payable,
  rankResearchReady,
} from "./habits";
import { bornAt, closingAt, sessionsOn, visitMinutes } from "./profiles";
import { questOrders } from "./quest-orders";
import { guidedBuild, guidedTraining } from "./first-steps";
import { genesToChoose, planFor } from "./genes";
import { dayReport, toppedEvolutions } from "./day-report";
import type { DayReport } from "./day-report";

export type { DayReport } from "./day-report";
import { pathOrder, previews, withPathTroop, type PathPreview } from "./paths";
import { leviathanHunt } from "./leviathan";
import { raidTarget, trainChoice, upkeepBudget } from "./raider";
import { collectRewards } from "./heroes";
import { plannedUpkeep, spliceOrders } from "./splicer";
import { bestDeposit, canGather, canSendGroup, isOpenTarget, strikes } from "./groups";
import type { Closing, HumanProfile } from "./profiles";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MICRO = 1_000_000;
const WAKES_AT = 7 * HOUR_MS;
const AWAKE = 16 * HOUR_MS;

export interface HumanOptions extends HumanProfile {
  readonly seed: number;
  readonly worldSeed: number;
  readonly slot: number;
  /**
   * Jouer les 27 chemins avant leur ouverture (aperçu des robots, RJ-04) : choisir une branche à
   * chaque fourche, faire naître ses cellules. Faux par défaut : le robot joue le jeu en ligne.
   * Une liste de fourches : celles-là seulement, pour mesurer une fourche à la fois (RJ-07).
   */
  readonly paths?: PathPreview;
  /** Pour les contrôles : chaque ordre tenté et sa réponse, et l'état à la fin de chaque jour. */
  readonly observe?: {
    readonly order?: (order: Order, result: OrderResult, before: PlayerState) => void;
    readonly dayEnd?: (state: PlayerState, day: number) => void;
  };
}

export interface HumanReport {
  readonly days: readonly DayReport[];
  /** Jour où chaque étape a été atteinte ; `null` si jamais. */
  readonly milestones: Readonly<Record<string, number | null>>;
  /** La partie figée à la fermeture de la saison : sa puissance et son rang (R-139). */
  readonly closing: Closing;
}

const noCounts = () => ({
  raidsWon: 0,
  raidsLost: 0,
  attacksRepelled: 0,
  attacksSuffered: 0,
  huntsWon: 0,
  starved: 0,
  chestsOpened: 0,
});

/** Fait jouer une saison à un joueur au rythme humain, et raconte chaque jour. */
export function simulateHuman(options: HumanOptions): HumanReport {
  const seasonStart = 1_800_000_000_000;
  let state = createPlayer(options.seed, seasonStart, bornAt(options, seasonStart + WAKES_AT), {
    worldSeed: options.worldSeed,
    slot: options.slot,
  });
  const counts = noCounts();
  const milestones = noMilestones();
  let today = 1;
  const reach = (name: string, done: boolean): void => {
    if (done && milestones[name] === null) milestones[name] = today;
  };

  const absorb = (events: readonly GameEvent[]): void => {
    for (const event of events) {
      if (event.type === "raidReturned" && !event.cancelled) {
        if (event.won) counts.raidsWon += 1;
        else {
          counts.raidsLost += 1;
          lostTo.add(event.rival);
        }
      }
      if (event.type === "attackRepelled") counts.attacksRepelled += 1;
      if (event.type === "attackSuffered") counts.attacksSuffered += 1;
      if (event.type === "huntReturned" && !event.cancelled && event.won) {
        counts.huntsWon += 1;
        if (event.prey.startsWith("e:")) reach("premier Léviathan vaincu", true);
      }
      if (event.type === "troopsStarved") counts.starved += event.count;
      if (event.type === "rewardOpened" || event.type === "chestOpened") counts.chestsOpened += 1;
    }
  };
  const pass = (now: number, signal = false): void => {
    const step = advance(state, Math.max(now, state.now));
    state = signal ? stampPresence(step.state, step.state.now) : step.state;
    absorb(step.events);
  };
  /** Ce que le dernier refus du Noyau a nommé : il le bâtit d'abord (rotation du lot 3). */
  let lacking: readonly OrganelleNeed[] = [];
  const send = (order: Order, now: number): boolean => {
    // Les ordres des héros sont ouverts avec leur écran (ADR 0139) : seul l'aperçu des 27
    // chemins reste.
    const result = applyOrder(state, order, now, { preview: previews(options.paths) });
    if (order.type === "upgrade" && order.organelle === "nucleus") lacking = nucleusLack(result);
    options.observe?.order?.(order, result, state);
    if (!result.ok) return false;
    state = result.state;
    absorb(result.events);
    return true;
  };

  let raidsToday = 0;
  /** Les rivaux qui l'ont battu : il n'y retourne plus. */
  const lostTo = new Set<string>();
  let nightSet = false;
  const bedtime = ((seasonStart + WAKES_AT + AWAKE) % DAY_MS) / 60_000;

  /** Faute de quoi payer : bloqué si rien ne se construit, sinon il attend seulement la suite. */
  const waiting = (): "poor" | "busy" => (state.construction === null ? "poor" : "busy");

  /** Lance la recherche du rang suivant au Réticulum dès qu'elle peut partir (lot 3). */
  const researchRank = (now: number): void => {
    if (rankResearchReady(state)) send({ type: "researchRank" }, now);
  };

  /** Lance un chantier : ce qui manque d'abord, puis l'amélioration la plus utile. */
  const build = (now: number): "started" | "nothing" | "poor" | "busy" => {
    // Le rang suivant des cellules filles passe avant le reste des dépenses (lot 3).
    researchRank(now);
    // Un chantier en cours : on remplit la file, s'il y a de la place.
    if (state.construction !== null && !queueHasRoom(state)) return "busy";
    const { first, open } = buildPriority(state, lacking);
    let wanted = false;
    for (const id of open) {
      const level = plannedLevel(state, id);
      if (level >= maxLevelOf(state, id)) continue;
      wanted = true;
      // Le Noyau commande : s'il bloque cet organite, c'est lui qu'on monte d'abord.
      if (level > 0 && level + 1 > nucleusCap(state, id)) {
        if (send({ type: "upgrade", organelle: "nucleus" }, now)) return "started";
        continue;
      }
      const cost = levelCost(state, id, level + 1);
      // Trop cher pour la réserve : il faut d'abord agrandir la Vacuole.
      const tooBig =
        cost.sugar > capacity(state, "sugar") || cost.bricks > capacity(state, "bricks");
      if (tooBig && id !== "vacuole" && plannedLevel(state, "vacuole") > 0) {
        if (send({ type: "upgrade", organelle: "vacuole" }, now)) return "started";
        continue;
      }
      // Pendant la course, on économise pour ce qui compte plutôt que de bâtir le reste.
      if (!affordable(state, cost)) {
        if (first.includes(id)) return waiting();
        continue;
      }
      if (
        send(
          level === 0 ? { type: "build", organelle: id } : { type: "upgrade", organelle: id },
          now,
        )
      ) {
        return "started";
      }
    }
    return wanted ? waiting() : "nothing";
  };

  const buildNext = (now: number): ReturnType<typeof build> => {
    const guided = guidedBuild(state, (order) => send(order, now));
    if (guided === null) return build(now);
    return guided ? "started" : waiting();
  };

  /** Exprime une évolution : la moins avancée d'abord (plus de tirage de saison, RJ-03). */
  const research = (now: number): "started" | "nothing" | "poor" | "busy" => {
    if (state.organelles.plasmid === 0) return "nothing";
    if (state.research !== null) return "busy";
    const ordered = [...EVOLUTION_IDS].sort(
      (one, other) => state.evolutions[one] - state.evolutions[other],
    );
    let wanted = false;
    for (const id of ordered) {
      const offer = researchOffer(state, id);
      if (offer.blocked !== null) continue;
      wanted = true;
      if (affordable(state, offer.cost) && send({ type: "research", evolution: id }, now)) {
        return "started";
      }
    }
    return wanted ? "poor" : "nothing";
  };

  /** Fait naître des cellules filles tant que la production les nourrit. */
  const train = (now: number): void => {
    if (guidedTraining(state, (order) => send(order, now))) return;
    const choice = pathOrder(state, options.seed, options.paths);
    if (choice !== null) send(choice, now);
    const budget = upkeepBudget(state);
    for (const order of spliceOrders(state, options, budget)) send(order, now);
    if (!canTrain(state) || state.training !== null) return;
    // La cellule de plus haut rang que son palier et sa recherche lui ouvrent (ADR 0112).
    const rank2 = TROOP_IDS.filter(
      (id) => BALANCE.troops[id].family !== null && troopShown(state, id),
    ).sort((one, other) => BALANCE.troops[other].rank - BALANCE.troops[one].rank);
    // Rang 2 dès qu'il est ouvert ; sinon les trois sortes de rang 1, à parts égales.
    const rank1: TroopId = (["hunter", "armored", "swift"] as const).reduce((least, id) =>
      state.troops[id] < state.troops[least] ? id : least,
    );
    // Le grand pilleur fait d'abord naître les Porteuses qui lui manquent pour rapporter son butin.
    const pick = trainChoice(state, options, now, withPathTroop(state, rank2[0] ?? rank1));
    const each = BALANCE.troops[pick.troop].upkeep * BALANCE.troopUpkeep.milliPerSecond;
    const room = Math.floor((budget - plannedUpkeep(state)) / each);
    const count = Math.min(room, payable(state, pick.troop), pick.most);
    if (count > 0) send({ type: "trainTroop", troop: pick.troop, count }, now);
    if (rank2.length > 0)
      reach(
        "première cellule de rang 2",
        TROOP_IDS.some((id) => state.troops[id] > 0 && BALANCE.troops[id].family !== null),
      );
  };

  const sortie = (now: number): void => {
    if (!canSendGroup(state)) return;
    const party = state.troops;
    const leviathan = leviathanHunt(state, now, options.dailyLeviathan);
    if (leviathan !== null && send(leviathan, now)) return;
    const target =
      state.tier >= 5 && raidsToday < options.raidsPerDay ? raidTarget(state, now, lostTo) : null;
    if (target !== null && send({ type: "sendRaid", rival: target.id, party: target.party }, now)) {
      raidsToday += 1;
      return;
    }
    if (state.tier >= BALANCE.ranking.tier) {
      const home = playerCell(state);
      const zone = state.zone;
      const predators = oceanPredators(state.worldSeed, now)
        .filter((entry) => entry.zone <= zone && isOpenTarget(state, entry.id, now))
        .sort((one, other) => cellDistance(home, one) - cellDistance(home, other))
        .slice(0, 8);
      for (const predator of predators) {
        const power = foePower(state, predatorOffer(state, predator, now).power);
        if (winChance(party, predator.kind, power) <= 50) continue;
        if (send({ type: "huntPredator", predator: predator.id, party }, now)) return;
      }
    }
    if (state.tier >= 4) {
      for (const prey of visiblePrey(state.worldSeed, state.slot)) {
        if (!isOpenTarget(state, prey.id, now)) continue;
        const power = foePower(state, preyOffer(prey).power);
        if (winChance(party, prey.kind, power) <= 50) continue;
        if (send({ type: "sendHunt", prey: prey.id, party }, now)) return;
      }
    }
  };

  /** Envoie récolter : le gisement de l'océan qui rapporte le plus, sinon un lieu de la goutte. */
  const harvest = (now: number): void => {
    if (!canGather(state)) return;
    if (state.tier >= BALANCE.ocean.tier) {
      const best = bestDeposit(state, now);
      if (best !== null && send({ type: "gather", deposit: best }, now)) return;
    }
    if (state.tier >= 3) {
      for (const place of visiblePlaces(state.worldSeed, state.slot)) {
        if (!isOpenTarget(state, place.id, now)) continue;
        const offer = placeOffer(place);
        if (harvestRoom(state, offer.resource) < offer.loot / 2) continue;
        if (send({ type: "sendExpedition", place: place.id }, now)) return;
      }
    }
  };

  /**
   * Zone suivante fermée : fait naître des cellules (sauf s'il économise pour sortir des eaux), et
   * rend faux. Zone suivante ouverte : aucune naissance, les cellules attendent la remontée ; rend
   * vrai si elle est payable. Bâtir et exprimer ne l'attendent pas.
   */
  const moveOrTrain = (now: number, ready: boolean): boolean => {
    // On ne déménage pas avec des cellules dehors : quand la remontée est ouverte, on les attend.
    const move = state.tier >= BALANCE.ocean.tier ? migrateOffer(state, now) : null;
    if (move?.open === true) return affordable(state, move.cost);
    if (!ready) train(now);
    return false;
  };
  /** Toujours ouverte et payable après la recherche, qui a pu dépenser ce qu'elle demandait. */
  const stillMoving = (moving: boolean, now: number) => moving && moveOrTrain(now, true);

  /** Tout ce que le joueur fait à un instant de sa connexion. */
  const act = (now: number): { build: string; research: string } => {
    for (const order of [...strikes(state), ...questOrders(state)]) send(order, now);
    collectRewards(
      () => state,
      (order) => send(order, now),
    );
    const genes = genesToChoose(state, planFor(options.raidsPerDay));
    if (genes !== null) send(genes, now);
    if (state.tier >= 5 && !nightSet && send({ type: "setNight", minute: bedtime }, now)) {
      nightSet = true;
    }
    if (state.alliance !== null) {
      if (!allianceToday(state).gift) send({ type: "claimGift" }, now);
      if (helpRequests(state) > 0) send({ type: "helpAllies" }, now);
      if (state.construction !== null && !state.construction.helped) send({ type: "askHelp" }, now);
    }
    // Prêt à sortir des eaux : on économise pour la sortie plutôt que de bâtir ou d'exprimer.
    const ready =
      state.tier >= BALANCE.apex.tier &&
      state.apex === null &&
      apexOffer(state).blocked === null &&
      !send({ type: "leaveWater" }, now);
    const built = ready ? "poor" : buildNext(now);
    // La file se remplit d'un coup : un chantier de plus tant qu'il y a de la place.
    for (let more = 0; built === "started" && more < BALANCE.buildQueue.size; more++) {
      if (buildNext(now) !== "started") break;
    }
    // Zone suivante fermée, les naissances passent avant la recherche : le butin du pilleur
    // nourrit d'abord son armée. Zone ouverte, seules les naissances attendent la remontée ; la
    // recherche part quand même, et peut la rendre impayable (revérifié plus bas).
    const moving = moveOrTrain(now, ready);
    const researched = ready ? "poor" : research(now);
    const target = boostTarget(state, now);
    if (target !== null) send({ type: "useBoost", target }, now);
    if (state.tier >= BALANCE.apex.tier && state.apex === null) send({ type: "leaveWater" }, now);
    if (state.tier >= 4 && !state.autoHarvest) send({ type: "setAutoHarvest", on: true }, now);
    // La recherche a pu dépenser ce que demandait la remontée : alors il sort et récolte.
    if (stillMoving(moving, now)) send({ type: "migrate" }, now);
    else {
      sortie(now);
      harvest(now);
    }
    // Les dons : avec ce qui dépasse, quand rien d'autre n'est à payer.
    if (state.alliance !== null && built !== "started" && researched !== "started") {
      const view = allianceView(state);
      const cost = donationCost();
      const rich =
        state.resources.sugar >= (capacity(state, "sugar") * 7) / 10 &&
        state.resources.bricks >= (capacity(state, "bricks") * 7) / 10;
      const tech =
        view?.recommended ??
        ALLIANCE_TECH_IDS.find(
          (id) => view !== null && techLevel(view.tech[id]) < BALANCE.alliance.tech.maxLevel,
        );
      if (
        rich &&
        tech !== undefined &&
        allianceToday(state).donations < donationsPerDay(state) &&
        affordable(state, cost)
      ) {
        send({ type: "donate", tech }, now);
      }
    }
    // Au début, on touche la cellule ; ensuite seulement quand le sucre manque.
    if (state.tier < 3 || state.resources.sugar < 20 * MICRO)
      send({ type: "harvest", taps: 30 }, now);
    return { build: built, research: researched };
  };

  const days: DayReport[] = [];
  for (let day = 1; day <= options.days; day++) {
    today = day;
    raidsToday = 0;
    const before = { ...counts };
    let nothing = 0;
    let poor = 0;
    const sessions = sessionsOn(options, day);
    for (let session = 0; session < sessions; session++) {
      const start =
        seasonStart + (day - 1) * DAY_MS + WAKES_AT + Math.floor((session * AWAKE) / sessions);
      const length = visitMinutes(options, day, session) * 60_000;
      let lastBuild = "";
      let lastResearch = "";
      let started = false;
      for (let now = start; now <= start + length; now += 15_000) {
        pass(now, [start, start + length].includes(now));
        const did = act(now);
        if (did.build === "started" || did.research === "started") started = true;
        lastBuild = did.build;
        lastResearch = did.research;
      }
      const idle = (value: string): boolean => value === "nothing";
      if (!started) {
        if (idle(lastBuild) && idle(lastResearch)) nothing += 1;
        // Des chantiers tournent (en cours ou en file) : il n'est pas bloqué, il attend.
        else if (lastBuild === "poor" || (lastResearch === "poor" && lastBuild !== "busy")) {
          poor += 1;
        }
      }
    }
    pass(seasonStart + day * DAY_MS - 60_000);
    options.observe?.dayEnd?.(state, day);

    // Les organites retirés (ADR 0135) ne montent plus : « tous », ce sont ceux que l'APEX demande.
    const open = APEX_ORGANELLES.filter((id) => organelleOpen(state, id));
    const maxed = open.filter((id) => state.organelles[id] >= maxLevelOf(state, id));
    reach("premier organite au niveau maximum", maxed.length > 0);
    reach("tous les organites au niveau maximum", state.tier >= 7 && maxed.length === open.length);
    const topped = toppedEvolutions(state);
    reach("première évolution au niveau maximum", topped.length > 0);
    reach("toutes les évolutions disponibles au maximum", topped.length === EVOLUTION_IDS.length);
    reach("zone de minuit atteinte", state.zone >= 1);
    reach("zone crépusculaire atteinte", state.zone >= 2);
    reach("zone éclairée atteinte", state.zone >= 3);
    reach("sortie des eaux", state.apex !== null && state.apex.place > 0);
    reach("Officier d'alliance", (state.alliance?.points ?? 0) >= BALANCE.alliance.officerPoints);

    days.push(dayReport(state, { counts, before, nothing, poor, maxed: maxed.length }));
  }
  return { days, milestones, closing: closingAt(state) };
}
