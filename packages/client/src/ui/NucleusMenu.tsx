import type { TextKey } from "@o27/data";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, RefObject } from "react";
import { menuKey, menuSpot } from "../game/nucleusMenu";
import type { MenuEntry } from "../game/nucleusMenu";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./NucleusMenu.css";

interface Props {
  readonly lang: Lang;
  readonly entries: readonly MenuEntry[];
  /** Le bouton qui l'a ouvert : le menu se pose sous lui, et lui rend le focus à la fermeture. */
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

/** Ferme le menu quand le doigt touche ailleurs, quand la page défile ou change de taille. */
function useCloseAway(menu: RefObject<HTMLDivElement | null>, onClose: () => void) {
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    const close = (): void => {
      latest.current();
    };
    const away = (event: PointerEvent): void => {
      if (!(event.target instanceof Node) || menu.current?.contains(event.target) !== true) close();
    };
    document.addEventListener("pointerdown", away, true);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [menu]);
}

/**
 * Le petit menu du noyau (ADR 0137) : une feuille de papier posée sous le noyau, des entrées en
 * lignes de sommaire. Il se ferme en touchant ailleurs, ou avec Échap ; au clavier, les flèches
 * passent d'une entrée à l'autre (rôle `menu`, règle F-11).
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
      onClose();
      if (event.key === "Escape") anchor.focus();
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
          className="nucleus-menu-item"
          data-testid={`nucleus-menu-${entry}`}
          onKeyDown={onKeyDown}
          onClick={() => {
            onChoose(entry);
          }}
        >
          {translate(lang, LABELS[entry])}
        </button>
      ))}
    </div>
  );
}
