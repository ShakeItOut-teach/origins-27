/**
 * Les gestes faits à l'écran (règle C-17), sur l'écran du gardien : combien de fois chaque
 * onglet et chaque rubrique ont été ouverts sur 30 jours (ADR 0062), les tutos (ADR 0068), puis
 * les autres gestes. Que des totaux, sans joueur.
 */
import { FAQ_IDS, TUTORIAL_IDS, TUTORIAL_TIMING_GESTURES } from "@o27/data";
import type { Gesture, TextKey, TutorialId } from "@o27/data";
import { ARRIVAL_GESTURE_NAMES } from "./arrivalMeasure";
import { COMFORT_GESTURE_NAMES } from "./comfortMeasure";
import { num, rows, text } from "./read";
import { PIGMENT_GESTURE_NAMES } from "./pigment";
import { SOUND_GESTURE_NAMES } from "./soundMeasure";
import { gestureName } from "./tabs";

export interface GestureTotal {
  readonly gesture: string;
  readonly count: number;
  /** Le nom à montrer, en français ou en anglais. */
  readonly label: TextKey;
}

/** Les gestes comptés qui ne sont ni un onglet ni une rubrique. */
type OtherGesture = Exclude<
  Gesture,
  | `tab${string}`
  | `rub${string}`
  | `tuto${string}`
  | `know${string}`
  | `help${string}`
  | `faq${string}`
>;

/** Leur nom : un geste ajouté à la liste sans nom est refusé par le compilateur. */
const OTHER_NAMES: Readonly<Record<OtherGesture, TextKey>> = {
  goTo: "gesture.goTo",
  stockOpen: "gesture.stockOpen",
  stockNewSeen: "gesture.stockNewSeen",
  tooOldSeen: "gesture.tooOldSeen",
  foeAtSeen: "gesture.foeAtSeen",
  foeAtMap: "gesture.foeAtMap",
  spotBack: "gesture.spotBack",
  newFoeBoost: "gesture.newFoeBoost",
  railAlerts: "gesture.railAlerts",
  attackBand: "gesture.attackBand",
  railTuto: "gesture.railTuto",
  railEvents: "gesture.railEvents",
  zoomOn: "gesture.zoomOn",
  zoomOff: "gesture.zoomOff",
  glyphName: "gesture.glyphName",
  barThrough: "gesture.barThrough",
  resourceSheet: "gesture.resourceSheet",
  foldHelpCell: "gesture.foldHelpCell",
  foldHelpGenes: "gesture.foldHelpGenes",
  foldHelpFamilies: "gesture.foldHelpFamilies",
  foldHelpCompanion: "gesture.foldHelpCompanion",
  foldHelpCentrosome: "gesture.foldHelpCentrosome",
  combatCard: "gesture.combatCard",
  combatDetail: "gesture.combatDetail",
  returnSummary: "gesture.returnSummary",
  troopSheet: "gesture.troopSheet",
  lockedTroops: "gesture.lockedTroops",
  oldTroops: "gesture.oldTroops",
  closedTroops: "gesture.closedTroops",
  birthLast: "gesture.birthLast",
  birthTyped: "gesture.birthTyped",
  birthSlid: "gesture.birthSlid",
  birthLotTen: "gesture.birthLotTen",
  birthLotHundred: "gesture.birthLotHundred",
  birthLotMax: "gesture.birthLotMax",
  birthQueued: "gesture.birthQueued",
  birthsOutrun: "gesture.birthsOutrun",
  updatesOpen: "gesture.updatesOpen",
  autoHarvestNotice: "gesture.autoHarvestNotice",
  autoHarvestUnderstood: "gesture.autoHarvestUnderstood",
  buildingHomeLink: "gesture.buildingHomeLink",
  buildingToHome: "gesture.buildingToHome",
  arrivalBand: "gesture.arrivalBand",
  missingBuildingLink: "gesture.missingBuildingLink",
  missingMoreLink: "gesture.missingMoreLink",
  rankPathLink: "gesture.rankPathLink",
  landRankLink: "gesture.landRankLink",
  slideArrange: "gesture.slideArrange",
  slideMove: "gesture.slideMove",
  slideWash: "gesture.slideWash",
  slideStain: "gesture.slideStain",
  cellTable: "gesture.cellTable",
  nextStep: "gesture.nextStep",
  storyRead: "gesture.storyRead",
  storyEnd: "gesture.storyEnd",
  storyDetail: "gesture.storyDetail",
  slideLift: "gesture.slideLift",
  nucleusMenu: "gesture.nucleusMenu",
  menuSlide: "gesture.menuSlide",
  menuColors: "gesture.menuColors",
  menuStain: "gesture.menuStain",
  menuReset: "gesture.menuReset",
  slideFromTable: "gesture.slideFromTable",
  legendCell: "gesture.legendCell",
  legendSheet: "gesture.legendSheet",
  legendEvents: "gesture.legendEvents",
  legendDrills: "gesture.legendDrills",
  legendAlliance: "gesture.legendAlliance",
  legendHeader: "gesture.legendHeader",
  legendRail: "gesture.legendRail",
  legendApex: "gesture.legendApex",
  legendArrival: "gesture.legendArrival",
  legendBattle: "gesture.legendBattle",
  legendReports: "gesture.legendReports",
  legendStory: "gesture.legendStory",
  legendMap: "gesture.legendMap",
  legendForecast: "gesture.legendForecast",
  eventSheet: "gesture.eventSheet",
  cutMenu: "gesture.cutMenu",
  cutMenuTable: "gesture.cutMenuTable",
  cutMenuCut: "gesture.cutMenuCut",
  cutMenuMove: "gesture.cutMenuMove",
  cutTableSort: "gesture.cutTableSort",
  cutTableTarget: "gesture.cutTableTarget",
  forecastJust: "gesture.forecastJust",
  forecastAdd: "gesture.forecastAdd",
  forecastSpy: "gesture.forecastSpy",
  cutPickCell: "gesture.cutPickCell",
  tournamentSeen: "gesture.tournamentSeen",
  tournamentMeeting: "gesture.tournamentMeeting",
  geneGrid: "gesture.geneGrid",
  genesOpen: "gesture.genesOpen",
  genesOpenGo: "gesture.genesOpenGo",
  geneRowConfirm: "gesture.geneRowConfirm",
  geneTraitsSwap: "gesture.geneTraitsSwap",
  heroSheet: "gesture.heroSheet",
  heroCapsule: "gesture.heroCapsule",
  heroChain: "gesture.heroChain",
  heroChances: "gesture.heroChances",
  heroDevourPreview: "gesture.heroDevourPreview",
  legendHeroes: "gesture.legendHeroes",
  legendCollection: "gesture.legendCollection",
  legendHeroSheet: "gesture.legendHeroSheet",
  legendCapsule: "gesture.legendCapsule",
  legendResearch: "gesture.legendResearch",
  legendKnow: "gesture.legendKnow",
  ...ARRIVAL_GESTURE_NAMES,
  ...SOUND_GESTURE_NAMES,
  ...PIGMENT_GESTURE_NAMES,
  ...COMFORT_GESTURE_NAMES,
};

function isOther(gesture: string): gesture is OtherGesture {
  return Object.hasOwn(OTHER_NAMES, gesture);
}

/** Le nom d'un geste compté ; `null` pour un nom que le jeu ne connaît pas. */
export function gestureLabel(gesture: string): TextKey | null {
  return gestureName(gesture) ?? (isOther(gesture) ? OTHER_NAMES[gesture] : null);
}

/** Un tuto sur 30 jours : combien de fois commencé, fini, passé. */
export interface TutorialTotal {
  readonly id: TutorialId;
  readonly label: TextKey;
  readonly started: number;
  readonly done: number;
  readonly skipped: number;
}

export interface GestureStats {
  readonly tabs: readonly GestureTotal[];
  readonly rubrics: readonly GestureTotal[];
  readonly tutorials: readonly TutorialTotal[];
  /** Comment les tutos se passent : l'étape passée, le temps au premier geste, « À savoir ». */
  readonly tutorialTiming: readonly GestureTotal[];
  /** L'aide (la bouée, « ? » avant l'ADR 0089) : ouvert, ouvert pendant un tuto, un tuto rejoué, chaque question ouverte. */
  readonly help: readonly GestureTotal[];
  readonly others: readonly GestureTotal[];
}

/** Les tutos comptés, dans l'ordre de la table ; un tuto jamais commencé n'est pas montré. */
export function tutorialTotals(counts: ReadonlyMap<string, number>): TutorialTotal[] {
  return TUTORIAL_IDS.flatMap((id) => {
    const started = counts.get(`tutoGo${id}`) ?? 0;
    const done = counts.get(`tutoOk${id}`) ?? 0;
    const skipped = counts.get(`tutoNo${id}`) ?? 0;
    if (started + done + skipped === 0) return [];
    const label: TextKey = `tuto.${id}.title`;
    return [{ id, label, started, done, skipped }];
  });
}

/** Les gestes de déroulé des tutos, dans l'ordre de la table ; ceux jamais comptés sont omis. */
function tutorialTiming(counts: ReadonlyMap<string, number>): GestureTotal[] {
  return TUTORIAL_TIMING_GESTURES.flatMap((gesture) => {
    const count = counts.get(gesture) ?? 0;
    const label: TextKey = `gesture.${gesture}`;
    return count > 0 ? [{ gesture, count, label }] : [];
  });
}

const HELP_NAMES: readonly (readonly [Gesture, TextKey])[] = [
  ["helpOpen", "gesture.helpOpen"],
  ["helpInTuto", "gesture.helpInTuto"],
  ["helpOnBadge", "gesture.helpOnBadge"],
  ["tutoReplay", "gesture.tutoReplay"],
  ...FAQ_IDS.map((id) => [`faq${id}`, `faq.${id}.q`] as const),
];

/** Les gestes de la page « Aide », dans cet ordre ; ceux jamais comptés sont omis. */
function helpTotals(counts: ReadonlyMap<string, number>): GestureTotal[] {
  return HELP_NAMES.flatMap(([gesture, label]) => {
    const count = counts.get(gesture) ?? 0;
    return count > 0 ? [{ gesture, count, label }] : [];
  });
}

/** Relit les gestes envoyés par le serveur (jour, palier, geste, nombre) ; `null` s'ils manquent. */
export function readGestures(value: unknown): GestureStats | null {
  if (!Array.isArray(value)) return null;
  const counts = new Map<string, number>();
  for (const row of rows(value)) {
    const gesture = text(row.geste);
    if (gesture === "") continue;
    counts.set(gesture, (counts.get(gesture) ?? 0) + num(row.nombre));
  }
  // Un nom inconnu (venu d'une version plus récente, ou abîmé) n'est pas montré.
  const all = [...counts]
    .flatMap(([gesture, count]) => {
      const label = gestureLabel(gesture);
      return label === null ? [] : [{ gesture, count, label }];
    })
    .sort((a, b) => b.count - a.count || a.gesture.localeCompare(b.gesture));
  const place = (total: GestureTotal) => gestureName(total.gesture) !== null;
  return {
    tabs: all.filter((total) => place(total) && total.gesture.startsWith("tab")),
    rubrics: all.filter((total) => place(total) && total.gesture.startsWith("rub")),
    tutorials: tutorialTotals(counts),
    tutorialTiming: tutorialTiming(counts),
    help: helpTotals(counts),
    others: all.filter((total) => !place(total)),
  };
}

/** La part d'un total dans sa liste, en pour cent arrondi. */
export function gestureShare(total: GestureTotal, list: readonly GestureTotal[]): number {
  const sum = list.reduce((all, item) => all + item.count, 0);
  return sum > 0 ? Math.round((total.count * 100) / sum) : 0;
}
