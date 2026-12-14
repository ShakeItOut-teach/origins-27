import type { TextKey } from "@o27/data";
import { attackFacts, attackLeft } from "../game/attack";
import { SCREEN_GLYPHS } from "../game/glyphs";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import { SheetFrame } from "./SheetFrame";
import "./AttackBand.css";

type Translate = (key: TextKey) => string;

/**
 * La bande de l'attaque (ADR 0102, choix 14A) : sous les compteurs, sur chaque écran, le temps
 * qui reste avant l'attaque. Toujours au même endroit ; un toucher ouvre la carte et la fiche.
 * Le lecteur d'écran l'entend une fois, quand elle paraît.
 */
export function AttackBand(props: {
  readonly at: number;
  readonly now: number;
  readonly lang: Lang;
  readonly t: Translate;
  readonly onOpen: () => void;
}) {
  const { t } = props;
  return (
    <div className="attack-row">
      <button
        type="button"
        className="attack-band"
        data-testid="attack-band"
        onClick={props.onOpen}
      >
        <Glyph name="screen-alert" layers={SCREEN_GLYPHS.alert} />
        <strong>{t("alarm.attack")}</strong>
        <span className="attack-band-left">{attackLeft(props.at, props.now, props.lang)}</span>
      </button>
      <p className="attack-band-voice" role="alert">
        {t("alarm.attack")}
      </p>
    </div>
  );
}

/**
 * La fiche de l'attaque, posée sur la carte de l'océan (ADR 0102, choix 16A) : qui attaque (le
 * rival annoncé, ADR 0105) et quand il arrive, en lignes séparées d'un filet (charte G-49).
 */
export function AttackSheet(props: {
  readonly at: number;
  readonly now: number;
  /** Le nom du rival annoncé. */
  readonly who: string | null;
  readonly lang: Lang;
  readonly t: Translate;
  readonly onClose: () => void;
}) {
  const { t } = props;
  return (
    <SheetFrame
      title={t("alarm.attack")}
      testId="attack-sheet"
      closeLabel={t("action.close")}
      onClose={props.onClose}
    >
      <dl className="attack-facts">
        {attackFacts(props.at, props.now, props.lang, props.who).map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd className={fact.number ? "attack-number" : undefined}>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </SheetFrame>
  );
}
