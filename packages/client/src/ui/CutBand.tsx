import { ZONE_COUNT, zoneOpenDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import type { CSSProperties } from "react";
import type { CutBand as Band, CutSpot } from "../game/cutLayout";
import type { CutTarget } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { formatFactor } from "../game/cutText";
import { formatDepth, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CutMine } from "./CutMine";
import type { CutOpen } from "./CutSheets";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly band: Band;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly targets: readonly CutTarget[];
  readonly spots: readonly CutSpot[];
  readonly trips: readonly CutTrip[];
  readonly wide: boolean;
  readonly width: number;
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
}

/** Le décor gravé d'une zone qu'on ne fait que voir : sa matière la plus courante. */
const DECOR = ["deposit-sugarCluster", "deposit-debris", "place-carcass", "place-sugarCluster"];

/**
 * Une zone de la coupe : son eau, éclairée de sa lumière (par paliers nets, G-29), son nom et sa
 * profondeur. La zone du joueur porte ses cibles ; au-dessus, ce qui reste à ouvrir et, tout en
 * haut, l'objectif ; au-dessous, les zones traversées.
 */
export function CutBand(props: Props) {
  const { band, lang } = props;
  const t = translate.bind(null, lang);
  const water = band.zone < ZONE_COUNT ? BALANCE.ocean.zones[band.zone] : undefined;
  const look = {
    top: `${String(band.top)}px`,
    height: `${String(band.height)}px`,
    "--cut-field": `var(--slide-field-${String(band.zone)})`,
  } as CSSProperties;
  return (
    <section
      className={`cut-band${band.mine ? " is-mine" : ""}${band.above && !band.open ? " is-closed" : ""}`}
      style={look}
      data-testid={`cut-band-${String(band.zone)}`}
      aria-label={t(zoneNameKey(band.zone))}
    >
      {props.world && (
        <p className="cut-band-name">
          {t(zoneNameKey(band.zone))}
          {water !== undefined && <span>{formatDepth(water.depth, lang)}</span>}
        </p>
      )}
      {band.zone === ZONE_COUNT - 1 && props.world && (
        <span className="cut-surface">{t("cut.surface")}</span>
      )}
      {band.mine ? <CutMine {...props} /> : <Elsewhere {...props} />}
    </section>
  );
}

/** Une zone qui n'est pas celle du joueur. */
function Elsewhere({ band, lang }: Props) {
  const t = translate.bind(null, lang);
  const decor = DECOR[band.zone];
  if (band.zone === ZONE_COUNT) {
    return (
      <div className="cut-card cut-goal">
        <span className="cut-kicker">
          <LineIcon name="power" size={20} />
          {t("cut.goal")}
        </span>
        <h3>{t("cut.goalTitle")}</h3>
        <p>{t("cut.goalText")}</p>
      </div>
    );
  }
  return (
    <>
      {decor !== undefined && (
        <img className="cut-decor" src={`/monde/${decor}.webp`} alt="" draggable={false} />
      )}
      {band.above && !band.open && (
        <div className="cut-card cut-closed">
          <span className="cut-kicker">
            <LineIcon name="lock" size={20} />
            {t(zoneNameKey(band.zone))}
          </span>
          <h3>{t("cut.opens").replace("{n}", String(zoneOpenDay(band.zone)))}</h3>
          <p>
            {t("cut.closedText").replace(
              "{r}",
              formatFactor(BALANCE.ocean.zones[band.zone]?.richPercent ?? 100, lang),
            )}
          </p>
        </div>
      )}
      {!band.above && <p className="cut-note">{t(band.zone === 0 ? "cut.born" : "cut.crossed")}</p>}
    </>
  );
}
