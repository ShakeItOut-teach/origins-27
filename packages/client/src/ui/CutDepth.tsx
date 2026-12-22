import { zoneNameKey } from "@o27/data";
import type { CSSProperties } from "react";
import type { CutBand } from "../game/cutLayout";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { waterToken } from "../game/tokens";
import { LineIcon } from "./LineIcon";

/**
 * La jauge des zones, au bord droit de la coupe : une case par zone, dans son eau, la vôtre
 * marquée. Toucher une zone y mène (son nom est dit à voix haute) : chaque case mesure 44 px au
 * moins (G-11) ; quand la colonne est trop courte pour les cinq, elles défilent. À côté, dans un
 * calque qui ne défile pas, les graduations de la règle en hauteur : la jauge part du haut de la
 * coupe, ce qui sort entre les boutons est caché par eux, jamais posé sur l'eau. Au-dessus et
 * au-dessous, le zoom (repris de l'ancienne carte, ADR 0143) : le pincement et Ctrl + molette en
 * sont les raccourcis, les touches + et − aussi.
 */
export function CutDepth(props: {
  readonly bands: readonly CutBand[];
  readonly lang: Lang;
  readonly onGo: (r: number) => void;
  /** S'approcher (> 1) ou reculer (< 1) ; `null` au bout du zoom de ce côté. */
  readonly onZoomIn: (() => void) | null;
  readonly onZoomOut: (() => void) | null;
  /** Les graduations de la hauteur : à combien de points du haut de la coupe, et leur nombre. */
  readonly ticks: readonly { readonly y: number; readonly value: number }[];
}) {
  const t = translate.bind(null, props.lang);
  return (
    <nav className="cut-depth" aria-label={t("cut.depth")} data-testid="cut-depth">
      <ZoomButton
        name={t("action.zoomIn")}
        icon="zoomIn"
        testId="zoom-in"
        onZoom={props.onZoomIn}
      />
      <div className="cut-depth-track">
        <div className="cut-depth-zones">
          {props.bands.map((band) => {
            const look = {
              flexGrow: band.rTo - band.rFrom,
              "--cut-field": `var(${waterToken(band.zone)})`,
            } as CSSProperties;
            const name = t(zoneNameKey(band.zone));
            return (
              <button
                key={band.zone}
                type="button"
                className={`cut-depth-zone${band.mine ? " is-mine" : ""}`}
                style={look}
                aria-label={fillText(t(band.mine ? "cut.you" : "cut.goTo"), { z: name })}
                aria-current={band.mine ? "location" : undefined}
                onClick={() => {
                  props.onGo((band.rFrom + band.rTo) / 2);
                }}
              />
            );
          })}
        </div>
        {props.ticks.map((tick) => (
          <span
            key={tick.y}
            className="cut-ruler-down"
            aria-hidden="true"
            data-testid="cut-ruler-down"
            style={{ top: `calc(${String(tick.y)}px - var(--touch) - var(--space-1))` }}
          >
            {String(tick.value)}
          </span>
        ))}
      </div>
      <ZoomButton
        name={t("action.zoomOut")}
        icon="zoomOut"
        testId="zoom-out"
        onZoom={props.onZoomOut}
      />
    </nav>
  );
}

/** Un bouton de zoom ; au bout du zoom, il s'éteint (on ne peut pas aller plus loin). */
function ZoomButton(props: {
  readonly name: string;
  readonly icon: "zoomIn" | "zoomOut";
  readonly testId: string;
  readonly onZoom: (() => void) | null;
}) {
  return (
    <button
      type="button"
      className="glyph-button cut-zoom"
      aria-label={props.name}
      data-testid={props.testId}
      disabled={props.onZoom === null}
      onClick={props.onZoom ?? undefined}
    >
      <LineIcon name={props.icon} />
    </button>
  );
}
