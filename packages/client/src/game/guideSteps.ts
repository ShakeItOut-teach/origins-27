import {
  firstSortie,
  nearRivals,
  placeOffer,
  preyOffer,
  questReady,
  raidOffer,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import {
  BALANCE,
  FIRST_TROOP_COUNT,
  HEROES,
  HERO_IDS,
  SEASON_DAYS,
  TUTORIALS,
  tutorialChapter,
} from "@o27/data";
import type { HeroId, OrganelleId, TroopId, TutorialId } from "@o27/data";
import type { GuideTextKey } from "@o27/data/guide";
import { firstMarch, marchTeam } from "./guideMarch";
import type { Tab } from "./tabs";

export interface GuideLook {
  readonly state: PlayerState;
  readonly seen: ReadonlySet<string>;
  readonly scene: boolean;
  readonly late: boolean;
}

export type GuideHole =
  | string
  | number
  | { readonly ms: number }
  | { readonly hero: HeroId }
  | { readonly troop: TroopId };

export interface GuideAim {
  readonly at: string | null;
  readonly say: GuideTextKey;
  readonly fill?: Readonly<Record<string, GuideHole>>;
  readonly ok?: GuideTextKey;
  readonly marks?: boolean;
  readonly waits?: boolean;
  readonly words?: boolean;
}

export interface GuideStep {
  readonly id: string;
  readonly chapter: TutorialId;
  readonly done: (look: GuideLook) => boolean;
  readonly aims: (look: GuideLook) => readonly GuideAim[];
  readonly tabs?: readonly Tab[];
  readonly reports?: boolean;
}

const named = (id: string): string => `[data-testid="${id}"]`;
const onTab = (tab: Tab): string => `${named(`tab-${tab}`)}[aria-selected="false"]`;
const onCell = (id: OrganelleId): string =>
  `.slide:not(.is-away) ${named(`slot-${id}`)}, ${named(`table-${id}`)}`;

const inSheet = (id: OrganelleId, name: string): string =>
  `.organelle-sheet.of-${id} ${named(name)}`;

const TO_CELL: GuideAim = { at: named("tab-cell"), say: "guide.cell" };
const CHESTS_TO_OPEN = 20;

const reaches = (state: PlayerState, id: OrganelleId, level: number): boolean =>
  state.organelles[id] >= level ||
  state.construction?.organelle === id ||
  state.buildQueue.some((entry) => entry.organelle === id);

function works(
  chapter: TutorialId,
  id: OrganelleId,
  level: number,
  [touch, act]: readonly [GuideTextKey, GuideTextKey],
): readonly GuideStep[] {
  return [
    {
      id: `${id}-start`,
      chapter,
      done: ({ state }) => reaches(state, id, level),
      aims: () => [
        { at: inSheet(id, "sheet-action"), say: act },
        { at: onCell(id), say: touch },
        TO_CELL,
      ],
    },
    {
      id: `${id}-finish`,
      chapter,
      done: ({ state }) => state.organelles[id] >= level,
      aims: () => [
        { at: inSheet(id, "boost-whole-construction"), say: "guide.finish" },
        { at: inSheet(id, "boost-construction"), say: "guide.finish" },
        { at: onCell(id), say: "guide.work" },
        TO_CELL,
      ],
    },
  ];
}

function tierOf(id: TutorialId): number {
  const found = TUTORIALS.find((tutorial) => tutorial.id === id);
  return found === undefined ? 0 : tutorialChapter(found);
}

const trained = (state: PlayerState): boolean =>
  state.training !== null || state.tier >= tierOf("Expedition");

const TO_TROOPS: readonly GuideAim[] = [{ at: onCell("nursery"), say: "guide.troops" }, TO_CELL];

function meets(id: string, role: string, say: GuideTextKey, troop?: TroopId): GuideStep {
  const fill = troop === undefined ? {} : { fill: { a: { troop } } };
  return {
    id,
    chapter: "Divide",
    done: ({ state, seen }) => seen.has(id) || trained(state),
    aims: () => [{ at: role, say, marks: true, ...fill }, ...TO_TROOPS],
  };
}

const role = (...roles: readonly string[]): string =>
  roles.map((one) => inSheet("nursery", `troop-role-${one}`)).join(", ");

const inScene = (what: string): string => `.capsule-veil ${what}`;

const OPENING: readonly GuideAim[] = [
  {
    at: inScene(`[data-testid="capsule-scene"]:has(.is-unlocked) ${named("capsule-next")}`),
    say: "guide.heroNew",
  },
  { at: inScene(named("capsule-next")), say: "guide.essences" },
  { at: inScene(`${named("capsule-egg")}:not(:disabled)`), say: "guide.chest" },
];

export interface NearestHero {
  readonly hero: HeroId;
  readonly missing: number;
}

export function nearestHero(state: PlayerState): NearestHero | null {
  const missing = HERO_IDS.filter((hero) => state.heroes.owned[hero] === undefined).map((hero) => ({
    hero,
    missing: HEROES.rarities[HEROES.heroes[hero].rarity].cells - state.heroes.cells[hero],
  }));
  return missing.sort((one, other) => one.missing - other.missing)[0] ?? null;
}

function summary(state: PlayerState): readonly GuideAim[] {
  const near = nearestHero(state);
  const at = inScene(named("summary-continue"));
  if (near === null) return [{ at, say: "guide.heroNew" }];
  const say = near.missing === 1 ? "guide.nearOne" : "guide.near";
  return [{ at, say, fill: { hero: { hero: near.hero }, n: near.missing } }];
}

const leastOf = <T>(list: readonly T[], cost: (one: T) => number): T | undefined =>
  [...list].sort((one, other) => cost(one) - cost(other))[0];

export function guidePlace(state: PlayerState): string | undefined {
  const sugar = visiblePlaces(state.worldSeed, state.slot).filter(
    (place) => placeOffer(place).resource === "sugar",
  );
  return leastOf(sugar, (place) => placeOffer(place).durationMs)?.id;
}

export function guidePrey(state: PlayerState): string | undefined {
  return leastOf(visiblePrey(state.worldSeed, state.slot), (prey) => preyOffer(prey).power)?.id;
}

export function guideRival(state: PlayerState): string | undefined {
  const robots = nearRivals(state).filter((rival) => !rival.human);
  return leastOf(robots, (rival) => raidOffer(state, rival, state.now).guard)?.id;
}

function onMap(kind: "place" | "prey", id: string | undefined): readonly string[] {
  const all = `.map-view:not([hidden]) ${named(`cut-target-${kind}`)}:not([data-away])`;
  return id === undefined ? [all] : [`${all}[data-id="${id}"]`, all];
}

const lastReport = (state: PlayerState, kind: Report["kind"]): Report | undefined =>
  state.reports.find((report) => report.kind === kind);

const waiting = (say: GuideTextKey, state: PlayerState, at: number): readonly GuideAim[] => [
  { at: null, say, fill: { t: { ms: at - state.now } }, waits: true },
];

const gained = (amount: number | undefined): number => Math.floor((amount ?? 0) / 1_000_000);

const onRow = (
  kind: Report["kind"],
  say: GuideTextKey,
  amount: number | undefined,
): readonly GuideAim[] => [
  {
    at: `${named("journal-row")}[data-kind="${kind}"]`,
    say,
    fill: { n: gained(amount) },
    ok: "guide.ok",
  },
  { at: onTab("stories"), say: "guide.report" },
];

function fightReport(aim: GuideAim, late: boolean): readonly GuideAim[] {
  const card: GuideAim = { ...aim, at: named("combat-card-next"), marks: true };
  return late ? [card, { ...aim, ok: "guide.ok" }] : [card];
}

function raidReport(state: PlayerState): GuideAim {
  const report = lastReport(state, "raid");
  if (report?.won !== true) return { at: null, say: "guide.raidLost" };
  return { at: null, say: "guide.raidWon", fill: { n: gained(report.sugar) } };
}

export const GUIDE_STEPS: readonly GuideStep[] = [
  ...works("Build", "mitochondrion", 1, ["guide.mito", "guide.mitoBuild"]),
  ...works("Bricks", "ribosome", 1, ["guide.ribo", "guide.riboBuild"]),
  {
    id: "names",
    chapter: "Nucleus",
    done: ({ seen }) => seen.has("names"),
    aims: () => [{ at: null, say: "guide.names", words: true }],
  },
  ...works("Nucleus", "nucleus", 2, ["guide.nucleus", "guide.nucleusUp"]),
  ...works("Divide", "nursery", 1, ["guide.nursery", "guide.nurseryBuild"]),
  meets("attack", role("frappe"), "guide.attack"),
  meets("defense", role("defend"), "guide.defense", "hunter"),
  meets("carry", role("porte", "file"), "guide.carry", "armored"),
  meets("back", role("frappe"), "guide.back", "swift"),
  {
    id: "train",
    chapter: "Divide",
    done: ({ state }) => state.tier >= tierOf("Expedition"),
    aims: () => [
      { at: inSheet("nursery", "boost-training"), say: "guide.trainFinish" },
      {
        at: inSheet("nursery", "train-hunter"),
        say: "guide.train",
        fill: { n: FIRST_TROOP_COUNT },
      },
      { at: role("frappe"), say: "guide.attack" },
      ...TO_TROOPS,
    ],
  },
  {
    id: "go",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state, seen }) =>
      seen.has("go") || firstSortie(state, "expedition") !== null || state.counters.mapHarvests > 0,
    aims: () => [{ at: null, say: "guide.go", ok: "guide.ok" }],
  },
  {
    id: "send",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state }) =>
      firstSortie(state, "expedition") !== null || state.counters.mapHarvests > 0,
    aims: ({ state }) => [
      { at: named("place-send"), say: "guide.send" },
      ...onMap("place", guidePlace(state)).map((at) => ({ at, say: "guide.place" }) as const),
      { at: onTab("map"), say: "guide.map" },
    ],
  },
  {
    id: "marches",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state, seen }) => seen.has("marches") || state.counters.mapHarvests > 0,
    aims: () => [
      { at: `.map-view:not([hidden]) ${named("cut-marches")}`, say: "guide.marches", marks: true },
      { at: onTab("map"), say: "guide.map" },
    ],
  },
  {
    id: "harvest",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state }) => state.counters.mapHarvests > 0,
    aims: ({ state }) => {
      const sortie = firstSortie(state, "expedition");
      return sortie === null ? [] : waiting("guide.harvestWait", state, sortie.returnsAt);
    },
  },
  {
    id: "harvest-report",
    chapter: "Expedition",
    tabs: ["stories"],
    done: ({ seen }) => seen.has("harvest-report"),
    aims: ({ state }) => onRow("harvest", "guide.harvestGain", lastReport(state, "harvest")?.sugar),
  },
  ...works("Heroes", "symbiosome", 1, ["guide.heroes", "guide.heroesBuild"]),
  {
    id: "chests",
    chapter: "Heroes",
    done: ({ state, scene }) =>
      !scene && (state.heroes.chests === 0 || state.heroes.opened >= CHESTS_TO_OPEN),
    aims: ({ state }) => [
      ...summary(state),
      ...OPENING,
      { at: named("hero-open-many"), say: "guide.chests", fill: { n: state.heroes.chests } },
      { at: named("hero-open-one"), say: "guide.chests", fill: { n: state.heroes.chests } },
      { at: onCell("symbiosome"), say: "guide.heroesVisit" },
      TO_CELL,
    ],
  },
  {
    id: "march",
    chapter: "Heroes",
    done: ({ state, seen }) => seen.has("march") || firstMarch(state).size === 0,
    aims: ({ state }) => [
      marchTeam(state),
      { at: named("march-1"), say: "guide.march" },
      { at: onCell("symbiosome"), say: "guide.marchVisit" },
      TO_CELL,
    ],
  },
  {
    id: "hunt",
    chapter: "Hunt",
    tabs: ["map"],
    done: ({ state }) => state.counters.huntsWon > 0,
    aims: ({ state }) => {
      const sortie = firstSortie(state, "hunt");
      if (sortie !== null) return waiting("guide.huntWait", state, sortie.returnsAt);
      return [
        {
          at: `${named("march-pick-1")}[aria-pressed="false"]:not(:disabled)`,
          say: "guide.marchPick",
        },
        { at: `${named("prey-send")}:not(:disabled)`, say: "guide.hunt" },
        ...onMap("prey", guidePrey(state)).map((at) => ({ at, say: "guide.prey" }) as const),
        { at: onTab("map"), say: "guide.huntMap" },
      ];
    },
  },
  {
    id: "hunt-report",
    chapter: "Hunt",
    tabs: ["stories"],
    done: ({ seen }) => seen.has("hunt-report"),
    aims: ({ state }) => onRow("hunt", "guide.huntGain", lastReport(state, "hunt")?.proteins),
  },
  {
    id: "raid",
    chapter: "Attack",
    tabs: ["stories"],
    done: ({ state }) => state.firstRaidDone && firstSortie(state, "raid") === null,
    aims: ({ state }) => {
      const sortie = firstSortie(state, "raid");
      if (sortie !== null) return waiting("guide.raidWait", state, sortie.returnsAt);
      const rival = guideRival(state);
      return [
        { at: `${named("rival-raid")}:not(:disabled)`, say: "guide.raid" },
        ...(rival === undefined
          ? []
          : [{ at: named(`rival-${rival}`), say: "guide.rival" } as const]),
        { at: `${named("rubric-rivals")}[aria-selected="false"]`, say: "guide.rivals" },
        { at: onTab("stories"), say: "guide.stories" },
      ];
    },
  },
  {
    id: "raid-report",
    chapter: "Attack",
    reports: true,
    done: ({ seen }) => seen.has("raid-report"),
    aims: ({ state, late }) => fightReport(raidReport(state), late),
  },
  {
    id: "night",
    chapter: "Attack",
    done: ({ seen }) => seen.has("night"),
    aims: () => [
      {
        at: null,
        say: "guide.night",
        fill: { t: { ms: BALANCE.rivals.night.hours * 3_600_000 } },
        ok: "guide.ok",
      },
    ],
  },
  {
    id: "quest",
    chapter: "Chest",
    done: ({ state, scene }) =>
      !scene &&
      (state.quests === null ||
        state.quests.items.some((quest) => quest.claimed) ||
        !state.quests.items.some(questReady)),
    aims: ({ state }) => [
      ...summary(state),
      ...OPENING,
      { at: `button[data-testid^="claim-"]`, say: "guide.quest" },
      { at: onCell("symbiosome"), say: "guide.questVisit" },
      TO_CELL,
    ],
  },
  {
    id: "end",
    chapter: "Chest",
    done: ({ seen }) => seen.has("end"),
    aims: () => [{ at: null, say: "guide.end", fill: { d: SEASON_DAYS }, ok: "guide.endOk" }],
  },
];

export const GUIDE_CHAPTERS: readonly TutorialId[] = [
  "Harvest",
  ...new Set(GUIDE_STEPS.map((step) => step.chapter)),
];

const LAST_TIER = Math.max(...GUIDE_CHAPTERS.map(tierOf));

export function guideStep(look: GuideLook): GuideStep | null {
  const { tier, tutorialRewards } = look.state;
  if (tier > LAST_TIER) return null;
  return (
    GUIDE_STEPS.find((step) => !tutorialRewards.includes(step.chapter) && !step.done(look)) ?? null
  );
}

export function dueChapter(look: GuideLook): TutorialId | null {
  const { tier, tutorialRewards } = look.state;
  const isDone = (chapter: TutorialId): boolean =>
    GUIDE_STEPS.every((step) => step.chapter !== chapter || step.done(look));
  return (
    GUIDE_CHAPTERS.find(
      (chapter) => tierOf(chapter) <= tier && !tutorialRewards.includes(chapter) && isDone(chapter),
    ) ?? null
  );
}
