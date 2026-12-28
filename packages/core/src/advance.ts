/** Faire passer le temps : production passive, fin des chantiers, retour des expéditions, paliers. */
import { autoHelp, ensureAlliance } from "./alliance";
import { allianceDue } from "./banners";
import { born, hungerAt, produce, starve } from "./births";
import { growsTogether, growth } from "./growth";
import { placeKeptUntil } from "./grudge";
import { trackFights } from "./amber";
import { awaitsDuel, bounceRaid, escortBack, escortDue, holdMs } from "./escort";
import { apexDue, apexLand } from "./apex";
import { huntBattle } from "./beast-battle";
import { earnChest } from "./chests";
import { contestStep } from "./contest";
import { energyAt, firstHourEnd, windowClosed } from "./energy";
import { earnHeroChests, nucleusHeroChests } from "./hero-chests";
import { harvestAgain, harvestResumesAt, resumeHarvest, stillAwaited } from "./auto-resume";
import { anoxiaEdge } from "./events";
import { leviathanDue, leviathanStrike } from "./leviathan";
import { moveArrives } from "./moves";
import { leagueStep } from "./league";
import { trackReports } from "./reports";
import { BALANCE, PLACE_RESOURCE, SEASON_DAYS, TROOP_IDS } from "@o27/data";
import { capacity, levelDuration, modifierPercent } from "./stats";
import { partyOf, partySize, resolveHunt } from "./hunt";
import { ensureQuests, renewQuests, trackQuests } from "./quests";
import { announceRaid, resolveIncoming } from "./incoming";
import { announceDue } from "./incoming-raid";
import { ensureIncoming } from "./protection";
import { duelRoom, raidBack, reserveRoom } from "./loot";
import { resolveRaid } from "./rivals";
import { ledBy } from "./sortie-hero";
import { removeSortie, sortiesOf } from "./sorties";
import type { SortieOf, SortieType } from "./sorties";
import type { Construction, Expedition, GameEvent, Hunt, PlayerState, Sortie, Step } from "./types";
import { DAY_MS } from "./types";
import { evaluateTier, nextSeasonDayAt, seasonEndsAt } from "./unlock";
import { spiesAt, spyHolds } from "./spy";
import { spliceDue, spliced } from "./splicing";
import { closeStaleUndo } from "./undo-window";
import { rankResearchDone } from "./troop-ranks";

/** Le chantier achevé, le suivant de la file démarre à l'instant même. */
function startNext(state: PlayerState, at: number, done: GameEvent): Step {
  const [next, ...rest] = state.buildQueue;
  if (next === undefined) return { state, events: [done] };
  const endsAt = at + levelDuration(state, next.organelle, next.toLevel);
  return {
    state: {
      ...state,
      buildQueue: rest,
      construction: { organelle: next.organelle, toLevel: next.toLevel, endsAt, helped: false },
    },
    events: [
      done,
      { type: "constructionStarted", at, organelle: next.organelle, toLevel: next.toLevel, endsAt },
    ],
  };
}

function complete(state: PlayerState, construction: Construction): PlayerState {
  const isNew = state.organelles[construction.organelle] === 0;
  return {
    ...state,
    construction: null,
    organelles: { ...state.organelles, [construction.organelle]: construction.toLevel },
    counters: isNew
      ? { ...state.counters, organellesBuilt: state.counters.organellesBuilt + 1 }
      : state.counters,
  };
}

/** Le filament est revenu : le butin entre dans la réserve, ce qui déborde est perdu. */
function comeBack(state: PlayerState, expedition: Expedition): Step {
  const resource = PLACE_RESOURCE[expedition.kind];
  const loot = expedition.cancelled ? 0 : expedition.loot;
  const room = Math.max(0, capacity(state, resource) - state.resources[resource]);
  const gained = Math.min(room, loot);
  const next: PlayerState = {
    ...removeSortie(state, expedition),
    resources: { ...state.resources, [resource]: state.resources[resource] + gained },
    counters: expedition.cancelled
      ? state.counters
      : { ...state.counters, mapHarvests: state.counters.mapHarvests + 1 },
    placeReadyAt:
      expedition.cancelled || /^[dv]:/.test(expedition.place)
        ? state.placeReadyAt
        : { ...state.placeReadyAt, [expedition.place]: expedition.returnsAt + expedition.restMs },
  };
  return {
    state: next,
    events: [
      {
        type: "expeditionReturned",
        at: expedition.returnsAt,
        place: expedition.place,
        resource,
        gained,
        lost: loot - gained,
        cancelled: expedition.cancelled,
        tripMs: expedition.returnsAt - expedition.startedAt,
      },
    ],
  };
}

/** Le groupe de chasse est rentré : survivantes à la maison, protéines dans la réserve. */
function huntBack(state: PlayerState, hunt: Hunt): Step {
  const won = hunt.outcome?.won === true;
  const losses = hunt.outcome?.losses ?? partyOf();
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] += hunt.party[id] - losses[id];
  const promised = won
    ? Math.floor(
        (hunt.proteins * (100 + modifierPercent(ledBy(state, hunt), "huntProteins"))) / 100,
      )
    : 0;
  // Un Léviathan vaincu ne rentre pas dans la réserve : sa récompense attend dans un coffre.
  const beast = won && hunt.prey.startsWith("e:");
  const room = Math.max(0, capacity(state, "proteins") - state.resources.proteins);
  const gained = beast ? 0 : Math.min(room, promised);
  const home: PlayerState = {
    ...removeSortie(state, hunt),
    troops,
    resources: { ...state.resources, proteins: state.resources.proteins + gained },
    counters: won ? { ...state.counters, huntsWon: state.counters.huntsWon + 1 } : state.counters,
    placeReadyAt: won
      ? { ...state.placeReadyAt, [hunt.prey]: hunt.returnsAt + hunt.restMs }
      : state.placeReadyAt,
  };
  const returned: GameEvent = {
    type: "huntReturned",
    at: hunt.returnsAt,
    prey: hunt.prey,
    won,
    gained,
    lost: beast ? 0 : promised - gained,
    losses: partySize(losses),
    cancelled: hunt.cancelled,
    tripMs: hunt.returnsAt - hunt.startedAt,
    ...huntBattle(hunt),
    ...(hunt.leader === undefined ? {} : { leader: hunt.leader }),
  };
  if (!beast) return { state: home, events: [returned] };
  const data = BALANCE.events.leviathan;
  const chest = earnChest(home, {
    kind: "leviathan",
    at: hunt.returnsAt,
    level: 0,
    sugar: 0,
    bricks: 0,
    proteins: promised,
    energy: data.energyGain,
    boosts: data.boosts,
  });
  return { state: chest.state, events: [returned, ...chest.events] };
}

/** Prochain instant où un groupe sorti (chasse ou attaque) demande quelque chose : le combat, puis le retour. */
function sortieDue(sortie: Sortie): number {
  if (sortie.type === "expedition" || sortie.cancelled) return sortie.returnsAt;
  if (sortie.outcome !== null) return sortie.returnsAt;
  // Contre un humain, le combat est rendu par le serveur : on ne l'attend pas sans fin.
  return sortie.type === "raid" && awaitsDuel(sortie)
    ? sortie.returnsAt + holdMs()
    : sortie.resolveAt;
}

function nextSortie<T extends SortieType>(state: PlayerState, type: T): SortieOf<T> | null {
  return sortiesOf(state, type).reduce<SortieOf<T> | null>(
    (first, sortie) => (first === null || sortieDue(sortie) < sortieDue(first) ? sortie : first),
    null,
  );
}

function nextDue(state: PlayerState, type: SortieType): number {
  const sortie = nextSortie(state, type);
  return sortie === null ? Number.POSITIVE_INFINITY : sortieDue(sortie);
}

function settle(state: PlayerState, now: number): PlayerState {
  const energy = energyAt(state, now);
  const spies = spiesAt(state, now);
  const places = Object.entries(state.placeReadyAt);
  const kept = places.filter(([id, readyAt]) => placeKeptUntil(id, readyAt) > now);
  const isSpied = ([id]: readonly [string, unknown]): boolean => spyHolds(state, id, now);
  const spied = Object.entries(state.spiedUntil).filter(isSpied);
  const intel = Object.entries(state.intel).filter(isSpied);
  const levels = Object.entries(state.spyLevels).filter(isSpied);
  const pruned =
    kept.length !== places.length ||
    spied.length !== Object.keys(state.spiedUntil).length ||
    levels.length !== Object.keys(state.spyLevels).length ||
    intel.length !== Object.keys(state.intel).length;
  if (
    energy.energy === state.energy &&
    energy.energyAt === state.energyAt &&
    spies.spies === state.spies &&
    spies.spiesAt === state.spiesAt &&
    !pruned
  ) {
    return state;
  }
  return {
    ...state,
    ...energy,
    ...spies,
    placeReadyAt: Object.fromEntries(kept),
    spiedUntil: Object.fromEntries(spied),
    spyLevels: Object.fromEntries(levels),
    intel: Object.fromEntries(intel),
  };
}

/**
 * Ce qui peut arriver pendant l'absence. À la même milliseconde, l'ordre est fixe : minuit,
 * chantier, recherche, recherche d'un rang, naissance, expédition, chasse, attaque envoyée,
 * renforts, arrivée d'un déplacement, attaque subie, APEX, Léviathan, famine, récolte
 * automatique qui repart (ADR 0236). Minuit passe avant
 * tout le reste : ce qui arrive à minuit pile compte pour le nouveau jour. Le chantier d'abord
 * ensuite : la réserve agrandie accueille le butin.
 */
const KINDS = [
  "midnight",
  "build",
  "research",
  "rank",
  "birth",
  "splice",
  "trip",
  "hunt",
  "raid",
  "escort",
  "move",
  "announce",
  "attack",
  "apex",
  "leviathan",
  "hunger",
  "again",
] as const;
type Kind = (typeof KINDS)[number];

type Due = Readonly<Record<Kind | "edge", number>>;

/**
 * Un instant de la saison, ou jamais s'il tombe après sa fin : le dernier minuit est celui qui
 * clôt le jour 27. Plus rien n'est programmé ensuite.
 */
function inSeason(current: PlayerState, at: number): number {
  return at <= current.seasonStart + SEASON_DAYS * DAY_MS ? at : Number.POSITIVE_INFINITY;
}

function dueTimes(current: PlayerState): Due {
  const never = Number.POSITIVE_INFINITY;
  return {
    // Chaque minuit de saison est un événement : les quêtes changent, et un palier qui
    // attendait son jour s'ouvre à cet instant précis, pas « quand le joueur revient ».
    midnight: inSeason(current, nextSeasonDayAt(current)),
    build: current.construction?.endsAt ?? never,
    research: current.research?.endsAt ?? never,
    rank: current.rankResearch?.endsAt ?? never,
    birth: current.training?.nextAt ?? never,
    splice: spliceDue(current),
    trip: nextDue(current, "expedition"),
    hunt: nextDue(current, "hunt"),
    raid: nextDue(current, "raid"),
    escort: escortDue(current.escort),
    move: current.move?.arrivesAt ?? never,
    // L'attaque est annoncée un peu avant : son attaquant est fixé à cet instant (ADR 0105).
    announce:
      inSeason(current, current.nextRaidAt ?? never) === never ? never : announceDue(current),
    // Après la saison, plus aucune attaque : rien ne grossit avec la durée de l'absence (B-22).
    attack: inSeason(current, current.nextRaidAt ?? never),
    apex: apexDue(current),
    leviathan: leviathanDue(current),
    hunger: hungerAt(current),
    again: inSeason(current, harvestResumesAt(current)),
    edge: Math.min(allianceDue(current), anoxiaEdge(current), firstHourEnd(current)),
  };
}

function rested(state: PlayerState, at: number): PlayerState {
  return firstHourEnd(state) === at ? windowClosed(state) : state;
}

function idle(state: PlayerState): Step {
  return { state, events: [] };
}

function atMidnight(ready: PlayerState, at: number): Step {
  // L'énergie est d'abord mise à jour : le coffre ouvert à minuit s'ajoute à la vraie jauge.
  const daily = ready.quests === null ? idle(ready) : renewQuests(settle(ready, at), at);
  // Puis la récompense de ligue du jour qui s'achève.
  const league = leagueStep(daily.state, at);
  return { state: league.state, events: [...daily.events, ...league.events] };
}

/** Un chantier fini ; un niveau du Noyau donne en plus ses coffres de héros (ADR 0139). */
function buildDone(ready: PlayerState, at: number): Step {
  const construction = ready.construction;
  if (construction === null) return idle(ready);
  const done = startNext(complete(ready, construction), at, {
    type: "constructionDone",
    at,
    organelle: construction.organelle,
    level: construction.toLevel,
  });
  if (construction.organelle !== "nucleus") return done;
  const chests = earnHeroChests(done.state, nucleusHeroChests(1), at);
  return { state: chests.state, events: [...done.events, ...chests.events] };
}

function researchDone(ready: PlayerState, at: number): Step {
  const research = ready.research;
  if (research === null) return idle(ready);
  return {
    state: {
      ...ready,
      research: null,
      evolutions: { ...ready.evolutions, [research.evolution]: research.toLevel },
    },
    events: [{ type: "evolutionDone", at, evolution: research.evolution, level: research.toLevel }],
  };
}

function tripBack(ready: PlayerState, at: number): Step {
  const expedition = nextSortie(ready, "expedition");
  if (expedition === null) return idle(ready);
  const back = comeBack({ ...ready, ...energyAt(ready, at) }, expedition);
  if (expedition.cancelled) return back;
  const again = harvestAgain(back.state, expedition.place);
  return { state: again.state, events: [...back.events, ...again.events] };
}

function huntStep(ready: PlayerState, at: number): Step {
  const hunt = nextSortie(ready, "hunt");
  if (hunt === null) return idle(ready);
  return hunt.cancelled || hunt.outcome !== null
    ? huntBack(ready, hunt)
    : resolveHunt(ready, hunt, at, false);
}

function raidStep(ready: PlayerState, at: number): Step {
  const raid = nextSortie(ready, "raid");
  if (raid === null) return idle(ready);
  if (raid.cancelled || raid.outcome !== null) {
    return raidBack(ready, raid, raid.versus === undefined ? duelRoom(ready) : reserveRoom(ready));
  }
  return awaitsDuel(raid) ? bounceRaid(ready, raid, at) : resolveRaid(ready, raid, at, false);
}

function escortStep(ready: PlayerState, at: number): Step {
  const escort = ready.escort;
  return escort === null ? idle(ready) : escortBack(ready, escort, at);
}

const HANDLERS: Readonly<Record<Kind, (ready: PlayerState, at: number) => Step>> = {
  midnight: atMidnight,
  build: buildDone,
  research: researchDone,
  rank: rankResearchDone,
  birth: born,
  splice: spliced,
  trip: tripBack,
  hunt: huntStep,
  raid: raidStep,
  escort: escortStep,
  move: moveArrives,
  announce: announceRaid,
  attack: resolveIncoming,
  apex: apexLand,
  leviathan: leviathanStrike,
  hunger: starve,
  again: idle,
};

function resumed(step: Step): Step {
  if (!stillAwaited(step.state, step.state.now)) return step;
  const again = resumeHarvest(step.state);
  return again.events.length === 0
    ? step
    : { state: again.state, events: [...step.events, ...again.events] };
}

/** Après chaque événement : paliers, alliance, concours, quêtes, bilans et rapports à jour. */
function settleTurn(step: Step, at: number): Step {
  const tiers = evaluateTier(step.state, at);
  const enlisted = ensureAlliance(tiers.state, at);
  // Un chantier qui démarre dans une alliance : l'aide part toute seule.
  const joined = autoHelp(enlisted.state, at);
  // Le concours de la semaine : on y entre, et chaque semaine qui s'achève est jugée à minuit.
  const allied = contestStep(joined.state, at);
  const events = [
    ...step.events,
    ...tiers.events,
    ...enlisted.events,
    ...joined.events,
    ...allied.events,
  ];
  const tracked = trackQuests(ensureIncoming(ensureQuests(allied.state, at), at), events);
  const fights = trackFights(tracked, events);
  return { state: trackReports(fights.state, fights.events), events: fights.events };
}

/**
 * Un tour de la boucle d'`advance` : le prochain événement daté, résolu à son heure exacte.
 * `null` quand plus rien n'arrive d'ici `now`.
 */
export function advanceTurn(current: PlayerState, now: number): Step | null {
  const due = dueTimes(current);
  // Le plus tôt gagne ; à égalité, le premier de la liste. `edge` passe après tous les autres.
  let at = due.edge;
  let kind: Kind | undefined;
  for (const entry of KINDS) {
    if (due[entry] < at || (due[entry] === at && kind === undefined)) {
      at = due[entry];
      kind = entry;
    }
  }
  if (at > now) return null;
  const batch = kind === "birth" || kind === "splice" ? grown(current, due, now) : null;
  if (batch !== null) return batch;
  const ready = produce(rested(current, at), at);
  const step = kind === undefined ? idle(ready) : HANDLERS[kind](ready, at);
  return settleTurn(kind === "birth" || kind === "splice" ? step : resumed(step), at);
}

/**
 * Vrai si les mises à jour d'après un événement n'ont rien à changer à cet instant. Elles ne
 * regardent ni les cellules filles ni les réserves : d'ici le prochain événement, des
 * naissances n'y changeront rien non plus.
 */
function settled(current: PlayerState, at: number): boolean {
  return settleTurn(idle(current), at).state === current;
}

function grown(current: PlayerState, due: Due, now: number): Step | null {
  const { trip, hunt, raid, escort, move, announce, attack, apex, leviathan, again } = due;
  const groups = Math.min(trip, hunt, raid, escort, move, announce, attack);
  const until = Math.min(now, groups, apex, leviathan, again);
  const before = Math.min(due.midnight, due.build, due.research, due.rank, due.edge);
  const limits = { until, before };
  const first = Math.min(due.birth, due.splice);
  if (!growsTogether(current, limits) || !settled(current, first)) return null;
  const step = growth(current, limits);
  return settleTurn(step, step.state.now);
}

/**
 * Amène l'état à l'instant `now`. Chaque événement daté (fin de chantier, naissance, retour,
 * combat, attaque subie, minuit) est résolu à son heure exacte : avancer en une fois ou en
 * plusieurs donne le même résultat.
 */
export function advance(state: PlayerState, now: number): Step {
  if (!Number.isSafeInteger(now) || now < state.now) {
    throw new RangeError("advance : le temps ne peut pas reculer");
  }
  // La saison fermée, la partie est figée : plus rien ne pousse, ne naît ni ne revient (R-139).
  const end = seasonEndsAt(state);
  if (state.now >= end) return idle(state);
  return advanceUntil(state, Math.min(now, end));
}

function advanceUntil(state: PlayerState, now: number): Step {
  let current = state;
  const events: GameEvent[] = [];
  for (let turn = advanceTurn(current, now); turn !== null; turn = advanceTurn(current, now)) {
    events.push(...turn.events);
    current = turn.state;
  }
  const step = evaluateTier(settle(produce(current, now), now), now);
  events.push(...step.events);
  const joined = ensureAlliance(step.state, now);
  events.push(...joined.events);
  const allied = contestStep(joined.state, now);
  events.push(...allied.events);
  const ready = ensureIncoming(ensureQuests(allied.state, now), now);
  return { state: closeStaleUndo(ready), events };
}
