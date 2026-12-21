import type { TextKey } from "@o27/data";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useCloseAway } from "../game/closeAway";
import { menuKey, menuSpot } from "../game/nucleusMenu";
import type { MenuEntry } from "../game/nucleusMenu";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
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
  slide: '[data-testid="slot-nucleus"]',
};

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
 * Le petit menu du noyau (ADR 0137, 0140) : un panneau de la nuit posé sous le noyau, des entrées
 * en lignes séparées d'un filet. Il se ferme en touchant ailleurs, avec Échap ou Tab, ou par une
 * entrée choisie, et rend alors le focus au noyau (celui de la vue ouverte, si elle change) ; au clavier, les flèches passent d'une entrée à l'autre (rôle `menu`,
 * règle F-11).
 */
export function NucleusMenu({ lang, entries, anchor, onChoose, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ readonly left: number; readonly top: number } | null>(null);
  useLayoutEffect(() => {
    const node = menu.current;
    if (node === null) return;
    const screen = { width: window.innerWidth, height: window.innerHeight };
    const size = { width: node.offsetWidth, height: node.offsetHeight };
    setSpot(menuSpot(anchor.getBoundingClientRect(), size, screen));
  }, [anchor]);
  // Posé, il se voit : le focus va à sa première entrée (caché, rien ne le prend).
  const placed = spot !== null;
  useEffect(() => {
    if (placed) menu.current?.querySelector("button")?.focus();
  }, [placed]);
  useCloseAway(menu, onClose);
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const items = [...(menu.current?.querySelectorAll("button") ?? [])];
    const at = items.findIndex((item) => item === document.activeElement);
    const next = menuKey(event.key, at, items.length);
    if (next === null) return;
    if (next === "close") {
      // Échap comme Tab : le focus revient au bouton qui a ouvert le menu.
      event.preventDefault();
      onClose();
      anchor.focus();
      return;
    }
    event.preventDefault();
    items[next]?.focus();
  };
  return (
    <div
      ref={menu}
      className={`nucleus-menu${spot === null ? " is-placing" : ""}`}
      style={
        spot === null ? undefined : { left: `${String(spot.left)}px`, top: `${String(spot.top)}px` }
      }
      role="menu"
      aria-label={translate(lang, "slide.menu")}
      data-testid="nucleus-menu"
    >
      {entries.map((entry) => (
        <button
          key={entry}
          type="button"
          role="menuitem"
          className="button-quiet nucleus-menu-item"
          data-testid={`nucleus-menu-${entry}`}
          onKeyDown={onKeyDown}
          onClick={() => {
            onChoose(entry);
            refocus(FOCUS_AFTER[entry], anchor);
          }}
        >
          {translate(lang, LABELS[entry])}
        </button>
      ))}
    </div>
  );
}
