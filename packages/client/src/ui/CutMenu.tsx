import type { PlayerState } from "@o27/core";
import { cutMenuEntries, CUT_MENU_FOCUS, CUT_MENU_ICONS, CUT_MENU_LABELS } from "../game/cutMenu";
import type { CutMenuEntry } from "../game/cutMenu";
import type { CutView } from "../game/cutMemory";
import { refocus } from "../game/refocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PopMenu } from "./PopMenu";
import "./CutMenu.css";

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
 * sur la lame (ADR 0150) : la même allure, les mêmes touches. Il se ferme en touchant ailleurs,
 * avec Échap ou Tab, et rend alors le focus au bouton qui l'a ouvert.
 */
export function CutMenu({ lang, state, view, anchor, onChoose, onClose }: Props) {
  return (
    <PopMenu
      className="cut-menu"
      label={translate(lang, "cut.menu")}
      testId="cut-menu"
      anchor={anchor}
      onClose={onClose}
      items={cutMenuEntries(state, view).map((entry) => ({
        key: entry,
        testId: `cut-menu-${entry}`,
        className: "cut-menu-item",
        kind: "icon",
        label: translate(lang, CUT_MENU_LABELS[entry]),
        content: <LineIcon name={CUT_MENU_ICONS[entry]} />,
        onClick: () => {
          if (entry === "move") anchor.focus();
          onChoose(entry);
          if (entry !== "move") refocus(CUT_MENU_FOCUS[entry], { preventScroll: true });
        },
      }))}
    />
  );
}
