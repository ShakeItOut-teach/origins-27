import type { TextKey } from "@o27/data";
import type { MenuEntry } from "../game/nucleusMenu";
import { translate } from "../game/text";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import type { Lang } from "../game/text";
import { PopMenu } from "./PopMenu";
import "./NucleusMenu.css";

interface Props {
  readonly lang: Lang;
  readonly entries: readonly MenuEntry[];
  /** Le bouton qui l'a ouvert : le menu se pose sous lui, et lui rend le focus quand il se ferme. */
  readonly anchor: HTMLElement;
  readonly onChoose: (entry: MenuEntry) => void;
  readonly onClose: () => void;
}

/** Le texte de chaque entrée : un verbe, qui dit ce qui va se passer (G-14). */
const LABELS: Readonly<Record<MenuEntry, TextKey>> = {
  table: "slide.toTable",
  slide: "slide.toSlide",
  colors: "slide.menu.colors",
  stain: "slide.menu.stain",
  reset: "slide.menu.reset",
};

/**
 * Les entrées qui changent de vue : le noyau qui a ouvert le menu disparaît avec elle, le focus va
 * au noyau de la vue qui s'ouvre (F-11). Les autres le rendent au noyau qui l'a ouvert.
 */
const FOCUS_AFTER: Partial<Readonly<Record<MenuEntry, string>>> = {
  table: '[data-testid="table-nucleus"]',
  slide: MARK_SELECTORS.slotNucleus,
};

/**
 * Un réglage ouvre sa fiche par-dessus le bas de l'écran : la fiche pose elle-même le focus sur sa
 * croix, et le rend au noyau en se fermant (F-12, ui/Dialog.tsx, ADR 0152, décision 16).
 */
const SHEET_FOCUS: ReadonlySet<MenuEntry> = new Set(["colors", "stain"]);

/** Le plus d'images qu'on attend la vue choisie (le tableau se charge à la demande). */
const FOCUS_TRIES = 60;

/**
 * Rend le focus au noyau qui a ouvert le menu, ou à celui de la vue choisie dès qu'elle est posée :
 * le tableau, chargé à la demande, peut arriver quelques images plus tard.
 */
function refocus(after: string | undefined, anchor: HTMLElement, tries = FOCUS_TRIES): void {
  requestAnimationFrame(() => {
    const target = after === undefined ? anchor : document.querySelector(after);
    if (target instanceof HTMLElement) target.focus();
    else if (tries > 1) refocus(after, anchor, tries - 1);
  });
}

/**
 * Le petit menu du noyau (ADR 0150, 0151) : un panneau de la nuit posé sous le noyau, des entrées
 * en lignes séparées d'un filet. Il se ferme en touchant ailleurs, avec Échap ou Tab, ou par une
 * entrée choisie, et rend alors le focus au noyau (celui de la vue ouverte, si elle change) ; au clavier, les flèches passent d'une entrée à l'autre (rôle `menu`,
 * règle F-11).
 */
export function NucleusMenu({ lang, entries, anchor, onChoose, onClose }: Props) {
  return (
    <PopMenu
      className="nucleus-menu"
      label={translate(lang, "slide.menu")}
      testId="nucleus-menu"
      anchor={anchor}
      onClose={onClose}
      items={entries.map((entry) => ({
        key: entry,
        testId: `nucleus-menu-${entry}`,
        className: "nucleus-menu-item",
        kind: "quiet",
        content: translate(lang, LABELS[entry]),
        onClick: () => {
          onChoose(entry);
          if (!SHEET_FOCUS.has(entry)) refocus(FOCUS_AFTER[entry], anchor);
        },
      }))}
    />
  );
}
