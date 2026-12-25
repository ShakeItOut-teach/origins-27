/**
 * La page « Aide » derrière la bouée (l'aide) (ADR 0068) : les questions ouvertes à ce palier, et les
 * tutos chapitre par chapitre. Un chapitre pas encore ouvert ne dit que son numéro et quand il
 * s'ouvre (règle F-03). Des fonctions pures : `ui/HelpSheet.tsx` ne fait qu'afficher.
 */
import { FAQS, TUTORIALS, chapterDay, faqTier, tutorialChapter } from "@o27/data";
import type { Faq, Gesture, TutorialId } from "@o27/data";
import type { TutorialMemory } from "./tutorial";
import { isTierOpen } from "./unlock";

/** Un tuto dans la liste : fait (« Rejouer ») ou pas encore (« Commencer »). */
export interface HelpTutorial {
  readonly id: TutorialId;
  readonly done: boolean;
}

/** Un chapitre de la liste. Fermé, il ne montre ni son nom ni ses tutos. */
export type HelpChapter =
  | {
      readonly chapter: number;
      readonly open: true;
      readonly tutorials: readonly HelpTutorial[];
      /** Les tutos pas encore faits. */
      readonly left: number;
    }
  | {
      readonly chapter: number;
      readonly open: false;
      /** Le jour où il s'ouvre, ou `null` s'il s'ouvre en jouant. */
      readonly day: number | null;
    };

/** Les questions ouvertes à ce palier, dans l'ordre de la liste. */
export function helpFaqs(tier: number): readonly Faq[] {
  return FAQS.filter((faq) => isTierOpen(faqTier(faq), tier));
}

/** Les chapitres qui ont des tutos, du premier au dernier. */
function chapters(): number[] {
  return [...new Set(TUTORIALS.map(tutorialChapter))].sort((a, b) => a - b);
}

export function helpChapters(tier: number, memory: TutorialMemory): HelpChapter[] {
  return chapters().map((chapter): HelpChapter => {
    if (!isTierOpen(chapter, tier)) return { chapter, open: false, day: chapterDay(chapter) };
    const tutorials = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) === chapter).map(
      (tutorial) => ({ id: tutorial.id, done: memory.done.has(tutorial.id) }),
    );
    return {
      chapter,
      open: true,
      tutorials,
      left: tutorials.filter((tutorial) => !tutorial.done).length,
    };
  });
}

/** Le geste compté quand une question s'ouvre (règle C-17). */
export function faqGesture(faq: Faq): Gesture {
  return `faq${faq.id}`;
}

/** La largeur à partir de laquelle l'en-tête montre la puissance : le même seuil que Counters.css. */
const WIDE_HEADER = "(min-width: 600px)";

/** L'en-tête a-t-il la place de la puissance, en ce moment ? Lu à l'ouverture de sa légende. */
export function headerShowsPower(): boolean {
  const read = (globalThis as { matchMedia?: (query: string) => MediaQueryList }).matchMedia;
  return typeof read === "function" && read(WIDE_HEADER).matches;
}
