import type { PlayerState } from "@o27/core";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useCloseAway } from "../game/closeAway";
import { cutMenuEntries, CUT_MENU_ICONS, CUT_MENU_LABELS } from "../game/cutMenu";
import type { CutMenuEntry } from "../game/cutMenu";
import type { CutView } from "../game/cutMemory";
import { menuKey, menuSpot } from "../game/nucleusMenu";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./NucleusMenu.css";

interface Props {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly view: CutView;
  /** Le bouton qui l'a ouvert : le menu se pose sous lui, et lui rend le focus à la fermeture. */
  readonly anchor: HTMLElement;
  readonly onChoose: (entry: CutMenuEntry) => void;
  readonly onClose: () => void;
}

/**
 * Le menu de la carte, ouvert d'un appui long sur votre cellule (ADR 0143), comme celui du noyau
 * sur la lame (ADR 0137) : la même allure, les mêmes touches. Il se ferme en touchant ailleurs,
 * avec Échap ou Tab, et rend alors le focus au bouton qui l'a ouvert.
 */
export function CutMenu({ lang, state, view, anchor, onChoose, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ readonly left: number; readonly top: number } | null>(null);
  useLayoutEffect(() => {
    const node = menu.current;
    if (node === null) return;
    const screen = { width: window.innerWidth, height: window.innerHeight };
    const size = { width: node.offsetWidth, height: node.offsetHeight };
    setSpot(menuSpot(anchor.getBoundingClientRect(), size, screen));
  }, [anchor]);
  const placed = spot !== null;
  useEffect(() => {
    if (placed) menu.current?.querySelector("button")?.focus();
  }, [placed]);
  useCloseAway(menu, onClose);
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const items = [...(menu.current?.querySelectorAll("button") ?? [])];
    const next = menuKey(
      event.key,
      items.findIndex((item) => item === document.activeElement),
      items.length,
    );
    if (next === null) return;
    event.preventDefault();
    if (next === "close") {
      onClose();
      anchor.focus();
      return;
    }
    items[next]?.focus();
  };
  return (
    <div
      ref={menu}
      className={`nucleus-menu is-icons${spot === null ? " is-placing" : ""}`}
      style={
        spot === null ? undefined : { left: `${String(spot.left)}px`, top: `${String(spot.top)}px` }
      }
      role="menu"
      aria-label={translate(lang, "cut.menu")}
      data-testid="cut-menu"
    >
      {cutMenuEntries(state, view).map((entry) => (
        <button
          key={entry}
          type="button"
          role="menuitem"
          className="glyph-button nucleus-menu-item"
          aria-label={translate(lang, CUT_MENU_LABELS[entry])}
          data-testid={`cut-menu-${entry}`}
          onKeyDown={onKeyDown}
          onClick={() => {
            onChoose(entry);
          }}
        >
          <LineIcon name={CUT_MENU_ICONS[entry]} />
        </button>
      ))}
    </div>
  );
}
