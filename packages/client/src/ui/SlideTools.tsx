import type { TextKey } from "@o27/data";
import type { SlidePanel } from "../game/nucleusMenu";
import type { Movable } from "../game/slideLayout";
import { STAINS, stainOf, withWash } from "../game/slideLook";
import type { SlideLook } from "../game/slideLook";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { GlyphClose } from "./GlyphClose";
import type { PigmentPicker } from "./PigmentPicker";
import "./SlideTools.css";

interface Props {
  readonly lang: Lang;
  readonly look: SlideLook;
  /** Le réglage choisi dans le menu du noyau : les couleurs des organites, ou le fond. */
  readonly panel: SlidePanel;
  /** L'organite choisi sur la lame, pour sa couleur ; ou `null`. */
  readonly picked: Movable | null;
  readonly onLook: (next: SlideLook) => void;
  readonly onClose: () => void;
  /**
   * Le nuancier, passé par la lame : chargés à la demande, les réglages n'importent rien de ce que
   * le premier écran porte déjà (règle F-15), sinon il se couperait en morceaux plus lourds.
   */
  readonly Picker: typeof PigmentPicker;
}

/**
 * Les réglages de la lame (ADR 0137), ouverts depuis le menu du noyau, sous la lame : la couleur
 * d'un organite (on le touche sur la lame, puis on prend un des six pigments ou celle d'origine),
 * ou le fond de la lame (une coloration). Le choix se voit tout de suite sur la lame. Un panneau de
 * la nuit posé sous le champ (ADR 0140) : une phrase, la croix qui referme, les choix.
 */
export function SlideTools({ lang, look, panel, picked, onLook, onClose, Picker }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="slide-tools" data-testid="slide-tools">
      <div className="slide-tools-head">
        <p className="slide-hint" role="status">
          {t(panel === "stain" ? "slide.stainTitle" : "slide.colors.hint")}
        </p>
        <GlyphClose label={t("action.close")} onClose={onClose} />
      </div>
      {panel === "colors" && picked !== null && (
        <div className="slide-panel">
          <Picker
            lang={lang}
            title={fillText(t("slide.colorOf"), { o: t(`organelle.${picked}.name`) })}
            picked={look.wash[picked] ?? null}
            onPick={(pigment) => {
              onLook(withWash(look, picked, pigment));
            }}
          />
          <button
            type="button"
            className="link-button"
            aria-pressed={look.wash[picked] === undefined}
            data-testid="slide-color-original"
            onClick={() => {
              onLook(withWash(look, picked, null));
            }}
          >
            {t("slide.colorOriginal")}
          </button>
        </div>
      )}
      {panel === "stain" && (
        <div className="slide-panel" role="group" aria-label={t("slide.stainTitle")}>
          {STAINS.map((stain) => (
            <button
              key={stain}
              type="button"
              className="button button-quiet button-small slide-stain-pick"
              aria-pressed={look.stain === stain}
              data-testid={`slide-stain-${stain}`}
              onClick={() => {
                onLook({ ...look, stain });
              }}
            >
              <span className="slide-swatch" style={stainOf(stain)} aria-hidden="true" />
              {t(`slide.stain.${stain}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
