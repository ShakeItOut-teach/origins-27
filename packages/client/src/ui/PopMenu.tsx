import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { KIND_CLASS } from "../game/buttonKind";
import type { ButtonKind } from "../game/buttonKind";
import { useCloseAway } from "../game/closeAway";
import { useBackKey } from "../game/useBackKey";
import { menuKey, menuSpot } from "../game/nucleusMenu";

/** Une entrée du menu : déjà rendue, avec ce qu'elle fait. */
export interface PopItem {
  readonly key: string;
  readonly testId: string;
  /** La classe propre de l'entrée (`nucleus-menu-item`, `cut-menu-item`), sans sa sorte. */
  readonly className: string;
  /**
   * La sorte du bouton (G-10), écrite une seule fois : sa classe de style en découle
   * (`KIND_CLASS`), et l'attribut `data-kind` que lisent les essais.
   */
  readonly kind: ButtonKind;
  /** Le nom dit à voix haute, quand l'entrée n'est qu'une icône. */
  readonly label?: string;
  readonly content: ReactNode;
  readonly onClick: () => void;
}

/**
 * Un petit menu posé sous le bouton qui l'a ouvert (le noyau sur la lame, ADR 0150 ; votre cellule
 * sur la carte, ADR 0143), écrit une seule fois : posé hors de l'écran le temps d'être mesuré, le
 * focus sur sa première entrée dès qu'il se voit, fermé en touchant ailleurs, avec Échap ou Tab,
 * qui rendent le focus au bouton ; les flèches passent d'une entrée à l'autre (rôle `menu`, F-11).
 */
export function PopMenu(props: {
  /** La classe du panneau (\`nucleus-menu\`, \`cut-menu\`) : sa feuille de style reste la sienne. */
  readonly className: string;
  readonly label: string;
  readonly testId: string;
  readonly anchor: HTMLElement;
  readonly items: readonly PopItem[];
  readonly onClose: () => void;
}) {
  const { anchor, onClose } = props;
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
  const leave = (): void => {
    onClose();
    anchor.focus();
  };
  useBackKey(leave);
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const items = [...(menu.current?.querySelectorAll("button") ?? [])];
    const at = items.findIndex((item) => item === document.activeElement);
    const next = menuKey(event.key, at, items.length);
    if (next === null) return;
    event.preventDefault();
    if (next === "close") {
      leave();
      return;
    }
    items[next]?.focus();
  };
  return (
    <div
      ref={menu}
      className={`${props.className}${spot === null ? " is-placing" : ""}`}
      style={
        spot === null ? undefined : { left: `${String(spot.left)}px`, top: `${String(spot.top)}px` }
      }
      role="menu"
      aria-label={props.label}
      data-testid={props.testId}
    >
      {props.items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="menuitem"
          className={`${KIND_CLASS[item.kind]} ${item.className}`}
          aria-label={item.label}
          data-testid={item.testId}
          data-kind={item.kind}
          onKeyDown={onKeyDown}
          onClick={item.onClick}
        >
          {item.content}
        </button>
      ))}
    </div>
  );
}
