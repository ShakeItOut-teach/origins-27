import { useSyncExternalStore } from "react";
import { noteGesture } from "../game/gestures";
import { pinchSetting } from "../game/pinch";
import type { PinchSetting } from "../game/pinch";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./ZoomPanel.css";
import { GoMark } from "./GoMark";

/**
 * L'entrée « Zoom » du menu de « Ma partie » : seulement dans l'application installée sur un écran tactile, le
 * seul endroit où le zoom à deux doigts est coupé (ADR 0088).
 */
export function ZoomEntry({
  lang,
  onOpen,
  setting = pinchSetting(),
}: {
  readonly lang: Lang;
  readonly onOpen: (panel: "zoom") => void;
  readonly setting?: PinchSetting;
}) {
  if (!setting.installed) return null;
  return (
    <button
      type="button"
      className="menu-entry"
      data-testid="menu-zoom"
      onClick={() => {
        onOpen("zoom");
      }}
    >
      {translate(lang, "menu.zoom")} <GoMark />
    </button>
  );
}

/**
 * La fiche « Zoom » de « Ma partie », dans l'application installée seulement (ADR 0088) : le
 * zoom à deux doigts y est coupé ; un bouton le rallume. Même forme que la fiche « Son ».
 */
export function ZoomPanel({
  lang,
  setting = pinchSetting(),
}: {
  readonly lang: Lang;
  readonly setting?: PinchSetting;
}) {
  const allowed = useSyncExternalStore(setting.subscribe, setting.get, setting.get);
  return (
    <div className="zoom-panel" data-testid="zoom-panel">
      <div className="zoom-panel-row">
        <span id="zoom-toggle-label">{translate(lang, "zoom.toggle")}</span>
        {/* Un nom fixe : aria-pressed dit s'il est activé (règle F-11). */}
        <button
          type="button"
          className="button button-small zoom-panel-toggle"
          aria-pressed={allowed}
          aria-labelledby="zoom-toggle-label"
          data-testid="zoom-toggle"
          onClick={() => {
            setting.set(!allowed);
            noteGesture(allowed ? "zoomOff" : "zoomOn");
          }}
        >
          {translate(lang, allowed ? "zoom.on" : "zoom.off")}
        </button>
      </div>
      <p className="zoom-panel-note">{translate(lang, "zoom.note")}</p>
    </div>
  );
}
