import type { Order } from "@o27/data";
import { useState } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { AutoHarvestSwitch } from "./AutoHarvestSwitch";
import "./DropLegend.css";

/**
 * Ce qui se lit sous la goutte, quand elle est montrée : sa légende de figure, comme sous la
 * cellule (« Fig. 2. — », ADR 0097), puis la récolte automatique une fois ouverte, écrite en
 * mots avec son état.
 */
export function DropLegend(props: {
  readonly lang: Lang;
  /** La récolte auto, en marche ou non ; `null` tant qu'elle n'existe pas (son palier). */
  readonly autoHarvest: boolean | null;
  readonly onOrder: (order: Order) => boolean;
}) {
  // Après le premier toucher, la phrase de la récolte auto est une nouvelle : elle se pose.
  const [touched, setTouched] = useState(false);
  return (
    <div className="drop-legend">
      <p className="lens-caption" data-testid="drop-caption">
        {translate(props.lang, "label.dropFigure")}
      </p>
      {props.autoHarvest !== null && (
        <AutoHarvestSwitch
          lang={props.lang}
          on={props.autoHarvest}
          news={touched}
          onToggle={(on) => {
            setTouched(true);
            props.onOrder({ type: "setAutoHarvest", on });
          }}
        />
      )}
    </div>
  );
}
