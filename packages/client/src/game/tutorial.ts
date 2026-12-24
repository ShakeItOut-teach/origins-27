/**
 * Les tutos à l'écran (ADR 0068) : lequel commence, à quelle étape on en est, ce que l'appareil
 * retient, et comment compter ce qui s'est passé. Rien ici ne touche à l'écran ni au jeu : des
 * fonctions pures, testées.
 */
import {
  CARDLESS_TUTORIALS,
  ORGANELLE_IDS,
  RESOURCE_IDS,
  TUTORIALS,
  TUTORIAL_IDS,
  TUTORIAL_VALUES,
  tutorialChapter,
} from "@o27/data";
import { isRecord } from "./read";
import { formatHours } from "./text";
import type {
  Gesture,
  TextKey,
  Tutorial,
  TutorialId,
  TutorialMark,
  TutorialPlace,
  TutorialStep,
} from "@o27/data";

/** Où l'appareil retient les tutos faits et passés. */
export const TUTORIALS_KEY = "o27.tutos.v1";
/** Le temps de jeu entre la fin d'un tuto et le début du suivant, sauf pour un chapitre neuf. */
export const TUTORIAL_GAP_MS = 60_000;
export const TUTORIAL_BREATH_MS = 1_000;
/** Le chapitre de l'arrivée : ses tutos s'enchaînent, sans attente entre eux (ADR 0147). */
export const ARRIVAL_CHAPTER = 0;

type Shelf = Pick<Storage, "getItem" | "setItem">;

/** Les tutos faits et passés sur cet appareil. */
export interface TutorialMemory {
  readonly done: ReadonlySet<TutorialId>;
  readonly skipped: ReadonlySet<TutorialId>;
  /** Le début de la saison dont parle cette mémoire (QV-19, `tutorialSeason.ts`). */
  readonly season?: number;
  /** Finis une saison d'avant et pas encore refaits : « J'ai déjà joué » les passe d'un coup. */
  readonly known?: ReadonlySet<TutorialId>;
  readonly owed?: ReadonlySet<TutorialId>;
}

/** Le tuto en cours : combien d'étapes « toucher » sont faites, et combien de touchers dans l'étape. */
export interface Running {
  readonly id: TutorialId;
  readonly touched: number;
  readonly taps: number;
  /** Quand il a commencé, et quand le premier geste a été fait (temps de l'horloge du jeu). */
  readonly startedAt: number;
  readonly firstAt: number | null;
  /** Rejoué depuis l'aide : finir ne change rien à ce que l'appareil retient. */
  readonly replay: boolean;
}

function idsOf(value: unknown): Set<TutorialId> {
  const ids = new Set<TutorialId>();
  if (!Array.isArray(value)) return ids;
  for (const entry of value) {
    const known = TUTORIAL_IDS.find((id) => id === entry);
    if (known !== undefined) ids.add(known);
  }
  return ids;
}

/** Ce qui est gardé sous la clé ; `null` si rien, si c'est illisible ou si l'appareil refuse. */
function readSaved(storage: Shelf): unknown {
  try {
    return JSON.parse(storage.getItem(TUTORIALS_KEY) ?? "null");
  } catch {
    return null;
  }
}

/**
 * Ce que l'appareil retient. La première fois (ou une valeur abîmée), un joueur déjà avancé ne
 * reçoit pas tous les tutos d'un coup : ceux des chapitres passés comptent comme faits.
 */
export function readTutorialMemory(storage: Shelf, tier: number): TutorialMemory {
  const saved = readSaved(storage);
  if (isRecord(saved)) {
    const memory = {
      done: idsOf(saved.done),
      skipped: idsOf(saved.skipped),
      ...("owed" in saved ? { owed: idsOf(saved.owed) } : {}),
    };
    if (typeof saved.season !== "number") return memory;
    return { ...memory, season: saved.season, known: idsOf(saved.known) };
  }
  const passed = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) < tier);
  return { done: new Set(passed.map((tutorial) => tutorial.id)), skipped: new Set() };
}

/** Garde ce que l'appareil retient ; `false` s'il refuse d'écrire (stockage bloqué ou plein). */
export function saveTutorialMemory(storage: Shelf, memory: TutorialMemory): boolean {
  try {
    storage.setItem(
      TUTORIALS_KEY,
      JSON.stringify({
        done: [...memory.done].sort(),
        skipped: [...memory.skipped].sort(),
        ...(memory.season === undefined
          ? {}
          : {
              season: memory.season,
              known: [...(memory.known ?? [])].sort(),
            }),
        ...(memory.owed === undefined ? {} : { owed: [...memory.owed].sort() }),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export const breathed = (quietAt: number | undefined, now: number): boolean =>
  quietAt === undefined || now < quietAt || now - quietAt >= TUTORIAL_BREATH_MS;

export const isCardless = (id: TutorialId): boolean => CARDLESS_TUTORIALS.includes(id);

/** Un tuto de la table. */
export function tutorialOf(id: TutorialId): Tutorial {
  const found = TUTORIALS.find((tutorial) => tutorial.id === id);
  if (found === undefined) throw new Error(`tuto inconnu : ${id}`);
  return found;
}

/** Les tutos ouverts à ce palier et pas encore faits ni passés, dans l'ordre de la table. */
export function pendingTutorials(tier: number, memory: TutorialMemory): Tutorial[] {
  return TUTORIALS.filter(
    (tutorial) =>
      tutorialChapter(tutorial) <= tier &&
      !memory.done.has(tutorial.id) &&
      !memory.skipped.has(tutorial.id),
  );
}

/** Le premier tuto de chaque chapitre : celui qui mène au chapitre suivant. */
function opensChapter(tutorial: Tutorial): boolean {
  const chapter = tutorialChapter(tutorial);
  return TUTORIALS.find((entry) => tutorialChapter(entry) === chapter) === tutorial;
}

/**
 * Le tuto qui commence maintenant, ou aucun. Toujours dans l'ordre de la table, rangée par
 * chapitre : jamais un chapitre à rebours, même quand le palier suivant s'ouvre avant que les
 * tutos du chapitre d'avant soient faits. Le premier tuto du chapitre ouvert commence tout de
 * suite ; les autres attendent `TUTORIAL_GAP_MS` après `since` (la fin du dernier tuto, ou
 * l'ouverture du jeu). Ceux du chapitre 0, l'arrivée, s'enchaînent sans attendre (ADR 0147). Un tuto que `canStart` refuse (un endroit qui n'existe pas pour ce
 * joueur, l'alliance sans alliance) attend son heure sans bloquer les suivants.
 */
export function nextTutorial(input: {
  readonly tier: number;
  readonly memory: TutorialMemory;
  readonly since: number;
  readonly now: number;
  readonly canStart?: (tutorial: Tutorial) => boolean;
}): Tutorial | null {
  const canStart = input.canStart ?? (() => true);
  const first = pendingTutorials(input.tier, input.memory).find(canStart);
  if (first === undefined) return null;
  if (tutorialChapter(first) === input.tier && opensChapter(first)) return first;
  if (tutorialChapter(first) === ARRIVAL_CHAPTER) return first;
  return input.now - input.since < TUTORIAL_GAP_MS ? null : first;
}

/** Un tuto qui commence. */
export function startTutorial(id: TutorialId, now: number, replay = false): Running {
  return { id, touched: 0, taps: 0, startedAt: now, firstAt: null, replay };
}

/** L'étape en cours, et sa place dans le tuto ; `null` quand tout est fait. */
export function currentStep(
  running: Running,
  isAt: (place: TutorialPlace) => boolean,
): { readonly index: number; readonly step: TutorialStep } | null {
  const steps = tutorialOf(running.id).steps;
  let touches = 0;
  for (const [index, step] of steps.entries()) {
    if ("at" in step) {
      if (!isAt(step.at)) return { index, step };
      continue;
    }
    if (touches >= running.touched) return { index, step };
    touches += 1;
  }
  return null;
}

/**
 * Le joueur a touché un repère. S'il est celui de l'étape en cours, le tuto avance d'un toucher ;
 * le premier geste est noté.
 */
export function touchMark(
  running: Running,
  mark: TutorialMark,
  context: { readonly isAt: (place: TutorialPlace) => boolean; readonly now: number },
): Running {
  const current = currentStep(running, context.isAt);
  if (current === null || !("touch" in current.step) || current.step.touch !== mark) {
    return running;
  }
  const taps = running.taps + 1;
  const firstAt = running.firstAt ?? context.now;
  if (taps < (current.step.times ?? 1)) return { ...running, taps, firstAt };
  return { ...running, touched: running.touched + 1, taps: 0, firstAt };
}

/**
 * Le dernier toucher n'a pas mené au but (le bouton d'une autre fiche, un ordre refusé) : le tuto
 * revient à ce geste, à un toucher près de le refaire. `null` s'il n'y a aucun toucher à défaire.
 */
export function rewindLastTouch(running: Running): Running | null {
  if (running.touched === 0) return null;
  const touches = tutorialOf(running.id).steps.filter((step) => "touch" in step);
  const last = touches[running.touched - 1];
  const times = last !== undefined && "touch" in last ? (last.times ?? 1) : 1;
  return { ...running, touched: running.touched - 1, taps: times - 1 };
}

/** Une étape « être à un endroit » faite compte aussi comme premier geste. */
export function notePlaceReached(running: Running, now: number): Running {
  return running.firstAt === null ? { ...running, firstAt: now } : running;
}

/** Ce que le cadre doit entourer pour l'étape en cours (ADR 0092). */
export type RingTarget =
  | { readonly kind: "place"; readonly place: TutorialPlace }
  | { readonly kind: "mark"; readonly mark: TutorialMark }
  | null;

/** Le repère visé s'il est à l'écran, sinon le premier chemin qui y mène, sinon rien. */
export function ringTarget(
  step: TutorialStep,
  visible: (mark: TutorialMark) => boolean,
): RingTarget {
  if ("at" in step) return { kind: "place", place: step.at };
  const mark = [step.touch, ...(step.via ?? [])].find(visible);
  return mark === undefined ? null : { kind: "mark", mark };
}

/** Les gestes qui restent à faire, pour le bandeau : « ● ○ », ou « 3 / 10 » pour un geste répété. */
export function stepProgress(
  running: Running,
  isAt: (place: TutorialPlace) => boolean,
): { readonly done: number; readonly total: number; readonly taps: number | null } {
  const steps = tutorialOf(running.id).steps;
  const current = currentStep(running, isAt);
  const index = current === null ? steps.length : current.index;
  const step = current?.step;
  const times = step !== undefined && "touch" in step ? (step.times ?? 1) : 1;
  return { done: index, total: steps.length, taps: times > 1 ? running.taps : null };
}

/** Un tuto fini ou passé, retenu ; un tuto rejoué ne change rien. */
export function rememberTutorial(
  memory: TutorialMemory,
  running: Running,
  outcome: "done" | "skipped",
): TutorialMemory {
  if (running.replay) return memory;
  const done = new Set(memory.done);
  const skipped = new Set(memory.skipped);
  if (outcome === "done") {
    done.add(running.id);
    skipped.delete(running.id);
  } else if (!done.has(running.id)) {
    skipped.add(running.id);
  }
  if (outcome === "skipped" || !isCardless(running.id)) return { ...memory, done, skipped };
  return { ...memory, done, skipped, owed: new Set([...(memory.owed ?? []), running.id]) };
}

/** Le geste compté pour le temps entre le début du tuto et le premier geste. */
export function firstGestureGesture(ms: number): Gesture {
  if (ms < 5_000) return "tutoFirstFast";
  if (ms < 15_000) return "tutoFirstSoon";
  if (ms < 60_000) return "tutoFirstSlow";
  return "tutoFirstLate";
}

/** Le geste compté pour le temps passé sur « À savoir ». */
export function knowGesture(ms: number): Gesture {
  if (ms < 3_000) return "knowQuick";
  if (ms <= 10_000) return "knowCalm";
  return "knowLong";
}

/** Le geste compté pour l'étape où l'on a passé (`index` compte depuis 0). */
export function skipStepGesture(index: number): Gesture {
  if (index <= 0) return "tutoNoStepOne";
  if (index === 1) return "tutoNoStepTwo";
  if (index === 2) return "tutoNoStepThree";
  return "tutoNoStepMore";
}

/**
 * Le texte d'un tuto : `{o:…}` prend le nom de l'organite, `{r:…}` celui de la ressource (dans les
 * mots choisis par le joueur), `{nom}` un chiffre de l'équilibrage, `{h:nom}` un nombre d'heures
 * de l'équilibrage écrit en durée (« 7 h 30 »).
 */
export function tutorialText(text: string, t: (key: TextKey) => string): string {
  return text.replace(/\{(?:(o|r|h):)?(\w+)\}/g, (whole, kind: string | undefined, id: string) => {
    if (kind === "o") {
      const organelle = ORGANELLE_IDS.find((entry) => entry === id);
      return organelle === undefined ? whole : t(`organelle.${organelle}.name`);
    }
    if (kind === "r") {
      const resource = RESOURCE_IDS.find((entry) => entry === id);
      return resource === undefined ? whole : t(`resource.${resource}`);
    }
    const value = TUTORIAL_VALUES[id];
    if (value === undefined) return whole;
    if (kind === "h") return formatHours(value, t("unit.hours"));
    return String(value);
  });
}
