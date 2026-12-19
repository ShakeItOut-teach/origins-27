import { zoneNameKey } from "@o27/data";
import type { CSSProperties } from "react";
import type { CutBand } from "../game/cutLayout";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

/**
 * La jauge des zones, au bord droit de la coupe : une case par zone, dans sa lumière, la vôtre
 * marquée du dégradé signature. Toucher une zone y mène (son nom est dit à voix haute).
 */
export function CutDepth(props: {
  readonly bands: readonly CutBand[];
  readonly lang: Lang;
  readonly onGo: (y: number) => void;
}) {
  return (
    <nav className="cut-depth" aria-label={translate(props.lang, "cut.depth")}>
      {props.bands.map((band) => {
        const look = {
          flexGrow: band.height,
          "--cut-field": `var(--slide-field-${String(band.zone)})`,
        } as CSSProperties;
        const name = translate(props.lang, zoneNameKey(band.zone));
        return (
          <button
            key={band.zone}
            type="button"
            className={`cut-depth-zone${band.mine ? " is-mine" : ""}`}
            style={look}
            aria-label={translate(props.lang, band.mine ? "cut.you" : "cut.goTo").replace(
              "{z}",
              name,
            )}
            aria-current={band.mine ? "location" : undefined}
            onClick={() => {
              props.onGo(band.top + band.height * 0.45);
            }}
          />
        );
      })}
    </nav>
  );
}
