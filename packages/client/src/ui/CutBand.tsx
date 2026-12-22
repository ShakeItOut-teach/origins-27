import { ZONE_COUNT, zoneFacts, zoneOpenDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import type { CSSProperties } from "react";
import type { CutBand as Band, PlaneFrame } from "../game/cutLayout";
import { worldArt } from "../game/cutTargets";
import { formatDepth, translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { waterToken } from "../game/tokens";
import { isOrderOpen } from "../game/unlock";
import { CutSeuil } from "./CutSeuil";
import { CutFacts } from "./CutFacts";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly band: Band;
  readonly frame: PlaneFrame;
  /** Points d'écran par case. */
  readonly k: number;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly onRise: () => void;
}

/** Le décor gravé d'une zone qu'on ne fait que voir : sa matière la plus courante. */
const DECOR = ["deposit-sugarCluster", "deposit-debris", "place-carcass", "place-sugarCluster"];

/** La place d'une zone dans la coupe, en points. */
function bandSpot(band: Band, frame: PlaneFrame, k: number): CSSProperties {
  return {
    top: `${String((band.rFrom - frame.rTop) * k)}px`,
    height: `${String((band.rTo - band.rFrom) * k)}px`,
  };
}

/**
 * Une zone de la coupe : son eau sombre, une marche par zone (G-29) ; son nom et sa profondeur
 * sont posés par-dessus les cibles (`CutBandName`). Ce qui s'y lit reste au milieu de l'écran
 * quand la coupe défile de côté. La zone juste au-dessus de la vôtre porte, en bas, la carte du
 * seuil ; plus haut, ce qui reste à ouvrir et, tout en haut, l'objectif ; au-dessous, les zones
 * traversées.
 */
export function CutBand(props: Props) {
  const { band, lang, frame, k } = props;
  const t = translate.bind(null, lang);
  const look = {
    ...bandSpot(band, frame, k),
    "--cut-field": `var(${waterToken(band.zone)})`,
  } as CSSProperties;
  return (
    <section
      className={`cut-band${band.mine ? " is-mine" : ""}${band.above && !band.open ? " is-closed" : ""}`}
      style={look}
      data-testid={`cut-band-${String(band.zone)}`}
      aria-label={t(zoneNameKey(band.zone))}
    >
      <div className="cut-band-view">
        {band.zone === ZONE_COUNT - 1 && props.world && (
          <span className="cut-surface">{t("cut.surface")}</span>
        )}
        {!band.mine && <Elsewhere {...props} />}
        {band.mine && band.zone >= ZONE_COUNT && <Seuil {...props} />}
      </div>
    </section>
  );
}

/** La carte du seuil, quand la remontée est débloquée. */
function Seuil({ state, lang, onRise, world }: Props) {
  if (!world || !isOrderOpen("migrate", state.tier)) return null;
  return <CutSeuil state={state} lang={lang} onRise={onRise} />;
}

/** Une zone qui n'est pas celle du joueur. */
function Elsewhere(props: Props) {
  const { band, lang, state } = props;
  const t = translate.bind(null, lang);
  if (band.zone === state.zone + 1 && props.world && isOrderOpen("migrate", state.tier)) {
    return <Seuil {...props} />;
  }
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
  const decor = DECOR[band.zone];
  return (
    <>
      {decor !== undefined && (
        <img
          className="cut-decor"
          src={worldArt(decor)}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
        />
      )}
      {band.above && !band.open && (
        <div className="cut-card cut-closed">
          <span className="cut-kicker">
            <LineIcon name="lock" size={20} />
            {t(zoneNameKey(band.zone))}
          </span>
          <CutFacts
            lang={lang}
            day={zoneOpenDay(band.zone)}
            rich={zoneFacts(band.zone).richPercent}
          />
        </div>
      )}
      {!band.above && <p className="cut-note">{t(band.zone === 0 ? "cut.born" : "cut.crossed")}</p>}
    </>
  );
}

/**
 * Le nom et la profondeur d'une zone, sur une étiquette (ADR 0143 : tout ce qui se lit est sur une
 * étiquette), dans un calque posé au-dessus des cibles : rien ne la couvre. Quand un être passe
 * dessous, elle devient transparente et on le voit (le propriétaire, 21/12/2026, `cutSeeThrough`).
 * L'étiquette ne prend aucun toucher, qui passe aux cibles dessous.
 */
export function CutBandName(props: {
  readonly band: Band;
  readonly frame: PlaneFrame;
  readonly k: number;
  readonly lang: Lang;
}) {
  const { band, lang } = props;
  const t = translate.bind(null, lang);
  const water = band.zone < ZONE_COUNT ? BALANCE.ocean.zones[band.zone] : undefined;
  return (
    <div className="cut-band-label" style={bandSpot(band, props.frame, props.k)}>
      <div className="cut-band-view">
        <p className="cut-band-name" data-see="name">
          {t(zoneNameKey(band.zone))}
          {water !== undefined && (
            <span>{fillText(t("label.depth"), { n: formatDepth(water.depth, lang) })}</span>
          )}
        </p>
      </div>
    </div>
  );
}
