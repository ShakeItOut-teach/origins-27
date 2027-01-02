import {
  firstSortie,
  isAlly,
  nearRivals,
  placeOffer,
  preyOffer,
  questReady,
  raidOffer,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { BALANCE, FIRST_TROOP_COUNT, TUTORIALS, tutorialChapter } from "@o27/data";
import type { OrganelleId, PreyKind, TutorialId } from "@o27/data";
import type { GuideTextKey, GuideWait } from "@o27/data/guide";
import type { GuideAim, GuideLook, GuideStep } from "./guideAim";
import { openingAims } from "./guideChests";
import { goalDays } from "./guideGoal";
import { EVERYONE, firstMarch } from "./guideMarch";
import type { Tab } from "./tabs";

const named = (id: string): string => `[data-testid="${id}"]`;
const onTab = (tab: Tab): string => `${named(`tab-${tab}`)}[aria-selected="false"]`;
const onCell = (id: OrganelleId): string =>
  `.slide:not(.is-away) ${named(`slot-${id}`)}, ${named(`table-${id}`)}`;

const inSheet = (id: OrganelleId, name: string): string =>
  `.organelle-sheet.of-${id} ${named(name)}`;

const CELL = named("tab-cell");
const CHESTS_TO_OPEN = 20;
const CHANCES = ".hero-chances";

const through = (
  places: readonly string[],
  aim: Pick<GuideAim, "say" | "fill" | "marks" | "also">,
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
      builds: id,
      done: ({ state }) => reaches(state, id, level),
      aims: () => [
        { at: inSheet(id, "sheet-action"), say },
        { at: onCell(id), lit: named("next-step"), say },
        { at: CELL, say },
      ],
    },
    {
      id: `${id}-finish`,
      chapter,
      done: ({ state }) => state.organelles[id] >= level,
      aims: () =>
        through([...boosts.map((boost) => inSheet(id, boost)), onCell(id), CELL], {
          say: "guide.finish",
          also: named("slide-finish"),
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

const meets = (
  id: string,
  at: string,
  say: GuideTextKey,
  isMet: GuideStep["done"] = () => false,
): GuideStep => ({
  id,
  chapter: "Divide",
  done: (look) => look.seen.has(id) || trained(look.state) || isMet(look),
  aims: () => [{ at, say, marks: true }, ...TO_TROOPS],
});

const role = (one: string): string => inSheet("nursery", `troop-role-${one}`);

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
  const robots = nearRivals(state).filter((rival) => !rival.human && !isAlly(state, rival));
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
  meets("defense", role("defend"), "guide.defense"),
  meets("carry", role("file"), "guide.carry"),
  meets("attack", role("frappe"), "guide.attack", ({ isAttack }) => isAttack === true),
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
      { at: named("hero-open-many"), also: CHANCES, say: "guide.chests" },
      { at: named("hero-open-one"), also: CHANCES, say: "guide.chests" },
      ...through([onCell("symbiosome"), CELL], { say: "guide.chests" }),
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
        `${named("prey-sheet")} ${EVERYONE}`,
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
        `${named("rival-sheet")} ${EVERYONE}`,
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
    done: ({ state, seen }) => seen.has("raid-report") || lastReport(state, "raid") === undefined,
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
    aims: ({ state }) => [
      { at: null, say: "guide.end", fill: { d: goalDays(state) }, ok: "guide.endOk" },
    ],
  },
];

export const GUIDE_CHAPTERS: readonly TutorialId[] = [
  ...new Set(GUIDE_STEPS.map((step) => step.chapter)),
];

export const LAST_GUIDED_TIER = Math.max(...GUIDE_CHAPTERS.map(tierOf));

export function guideStep(look: GuideLook): GuideStep | null {
  const { tutorialRewards } = look.state;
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
