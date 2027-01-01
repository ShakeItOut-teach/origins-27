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
import { BALANCE, FIRST_TROOP_COUNT, SEASON_DAYS, TUTORIALS, tutorialChapter } from "@o27/data";
import type { HeroId, OrganelleId, PreyKind, TutorialId } from "@o27/data";
import type { GuideTextKey, GuideWait } from "@o27/data/guide";
import { openingAims } from "./guideChests";
import { TEAM, firstMarch } from "./guideMarch";
import type { OpeningShown } from "./openingDesk";
import type { Tab } from "./tabs";

export interface GuideLook {
  readonly state: PlayerState;
  readonly seen: ReadonlySet<string>;
  readonly scene: boolean;
  readonly late: boolean;
  readonly opening?: OpeningShown | null;
}

export type GuideHole = string | number | { readonly ms: number } | { readonly hero: HeroId };

export interface GuideAim {
  readonly at: string | null;
  readonly lit?: string;
  readonly say: GuideTextKey;
  readonly fill?: Readonly<Record<string, GuideHole>> | undefined;
  readonly ok?: GuideTextKey;
  readonly marks?: boolean;
  readonly waits?: GuideWait;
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

const CELL = named("tab-cell");
const CHESTS_TO_OPEN = 20;

const through = (
  places: readonly string[],
  aim: Pick<GuideAim, "say" | "fill" | "marks">,
): readonly GuideAim[] => places.map((at) => ({ at, ...aim }));

const reaches = (state: PlayerState, id: OrganelleId, level: number): boolean =>
  state.organelles[id] >= level ||
  state.construction?.organelle === id ||
  state.buildQueue.some((entry) => entry.organelle === id);

function works(
  chapter: TutorialId,
  id: OrganelleId,
  level: number,
  say: GuideTextKey,
): readonly GuideStep[] {
  const boosts = ["boost-whole-construction", "boost-construction"];
  return [
    {
      id: `${id}-start`,
      chapter,
      done: ({ state }) => reaches(state, id, level),
      aims: () => through([inSheet(id, "sheet-action"), onCell(id), CELL], { say }),
    },
    {
      id: `${id}-finish`,
      chapter,
      done: ({ state }) => state.organelles[id] >= level,
      aims: () =>
        through([...boosts.map((boost) => inSheet(id, boost)), onCell(id), CELL], {
          say: "guide.finish",
        }),
    },
  ];
}

function tierOf(id: TutorialId): number {
  const found = TUTORIALS.find((tutorial) => tutorial.id === id);
  return found === undefined ? 0 : tutorialChapter(found);
}

const trained = (state: PlayerState): boolean =>
  state.training !== null || state.tier >= tierOf("Expedition");

const TO_TROOPS = through([onCell("nursery"), CELL], { say: "guide.troops" });

const meets = (id: string, at: string, say: GuideTextKey): GuideStep => ({
  id,
  chapter: "Divide",
  done: ({ state, seen }) => seen.has(id) || trained(state),
  aims: () => [{ at, say, marks: true }, ...TO_TROOPS],
});

const role = (...roles: readonly string[]): string =>
  roles.map((one) => inSheet("nursery", `troop-role-${one}`)).join(", ");

const leastOf = <T>(list: readonly T[], cost: (one: T) => number): T | undefined =>
  [...list].sort((one, other) => cost(one) - cost(other))[0];

export function guidePlace(state: PlayerState): string | undefined {
  const sugar = visiblePlaces(state.worldSeed, state.slot).filter(
    (place) => placeOffer(place).resource === "sugar",
  );
  return leastOf(sugar, (place) => placeOffer(place).durationMs)?.id;
}

const easyPrey = (state: PlayerState): { id: string; kind: PreyKind } | undefined =>
  leastOf(visiblePrey(state.worldSeed, state.slot), (prey) => preyOffer(prey).power);

export const guidePrey = (state: PlayerState): string | undefined => easyPrey(state)?.id;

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

function waiting(state: PlayerState, waits: GuideWait): readonly GuideAim[] | null {
  const sortie = firstSortie(state, waits);
  if (sortie === null) return null;
  const left = { ms: sortie.returnsAt - state.now };
  return [{ at: null, say: "guide.wait", fill: { t: left }, waits }];
}

const gained = (amount: number | undefined): number => Math.floor((amount ?? 0) / 1_000_000);

function onRow(
  kind: Report["kind"],
  say: GuideTextKey,
  amount: number | undefined,
): readonly GuideAim[] {
  const aim = { say, fill: { n: gained(amount) } };
  const lit = `${named("journal-row")}[data-kind="${kind}"]`;
  return [
    { at: null, lit, ...aim, ok: "guide.ok" },
    { at: onTab("stories"), ...aim },
  ];
}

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
  ...works("Build", "mitochondrion", 1, "guide.mito"),
  ...works("Bricks", "ribosome", 1, "guide.ribo"),
  {
    id: "names",
    chapter: "Nucleus",
    done: ({ seen }) => seen.has("names"),
    aims: () => [{ at: null, say: "guide.names", words: true }],
  },
  ...works("Nucleus", "nucleus", 2, "guide.nucleus"),
  ...works("Divide", "nursery", 1, "guide.nursery"),
  meets("attack", role("frappe"), "guide.attack"),
  meets("defense", role("defend"), "guide.defense"),
  meets("carry", role("porte", "file"), "guide.carry"),
  {
    id: "train",
    chapter: "Divide",
    done: ({ state }) => state.tier >= tierOf("Expedition"),
    aims: () => [
      { at: inSheet("nursery", "boost-training"), say: "guide.finish" },
      ...through([inSheet("nursery", "train-hunter"), role("frappe"), onCell("nursery"), CELL], {
        say: "guide.train",
        fill: { n: FIRST_TROOP_COUNT },
      }),
    ],
  },
  {
    id: "send",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state }) =>
      firstSortie(state, "expedition") !== null || state.counters.mapHarvests > 0,
    aims: ({ state }) =>
      through([named("place-send"), ...onMap("place", guidePlace(state)), onTab("map")], {
        say: "guide.send",
      }),
  },
  {
    id: "marches",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state, seen }) => seen.has("marches") || state.counters.mapHarvests > 0,
    aims: () => [
      {
        at: `${named("marches-sheet")} ${named("glyph-close")}`,
        say: "guide.marches",
        marks: true,
      },
      ...through([`.map-view:not([hidden]) ${named("cut-marches")}`, onTab("map")], {
        say: "guide.marches",
      }),
    ],
  },
  {
    id: "harvest",
    chapter: "Expedition",
    tabs: ["map"],
    done: ({ state }) => state.counters.mapHarvests > 0,
    aims: ({ state }) => waiting(state, "expedition") ?? [],
  },
  {
    id: "harvest-report",
    chapter: "Expedition",
    tabs: ["stories"],
    done: ({ seen }) => seen.has("harvest-report"),
    aims: ({ state }) => onRow("harvest", "guide.harvestGain", lastReport(state, "harvest")?.sugar),
  },
  ...works("Heroes", "symbiosome", 1, "guide.heroes"),
  {
    id: "chests",
    chapter: "Heroes",
    done: ({ state, scene }) =>
      !scene && (state.heroes.chests === 0 || state.heroes.opened >= CHESTS_TO_OPEN),
    aims: (look) => [
      ...openingAims(look, "guide.chests"),
      ...through([named("hero-open-many"), named("hero-open-one"), onCell("symbiosome"), CELL], {
        say: "guide.chests",
      }),
    ],
  },
  {
    id: "march",
    chapter: "Heroes",
    done: ({ state, seen }) => seen.has("march") || firstMarch(state).size === 0,
    aims: () => [
      { at: named("march-save"), say: "guide.march", marks: true },
      ...through([named("march-1"), onCell("symbiosome"), CELL], { say: "guide.march" }),
    ],
  },
  {
    id: "hunt",
    chapter: "Hunt",
    tabs: ["map"],
    done: ({ state }) => state.counters.huntsWon > 0,
    aims: ({ state }) => {
      const prey = easyPrey(state);
      const places = [
        ...TEAM.map((one) => `${named("prey-sheet")} ${one}`),
        `${named("prey-send")}:not(:disabled)`,
        ...onMap("prey", prey?.id),
        onTab("map"),
      ];
      const fill = { prey: prey?.kind ?? "soft" };
      return waiting(state, "hunt") ?? through(places, { say: "guide.hunt", fill });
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
      const rival = guideRival(state);
      const places = [
        ...TEAM.map((one) => `${named("rival-sheet")} ${one}`),
        `${named("rival-raid")}:not(:disabled)`,
        ...(rival === undefined ? [] : [named(`rival-${rival}`)]),
        `${named("rubric-rivals")}[aria-selected="false"]`,
        onTab("stories"),
      ];
      return waiting(state, "raid") ?? through(places, { say: "guide.raid" });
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
    aims: (look) => [
      ...openingAims(look, "guide.quest"),
      ...through([`button[data-testid^="claim-"]`, onCell("symbiosome"), CELL], {
        say: "guide.quest",
      }),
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
