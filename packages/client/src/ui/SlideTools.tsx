import type { TextKey } from "@o27/data";
import type { RefObject } from "react";
import type { SlidePanel } from "../game/nucleusMenu";
import type { Movable } from "../game/slidePlace";
import { STAINS, stainOf, withWash } from "../game/slideLook";
import type { SlideLook } from "../game/slideLook";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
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
  /** Le champ de la lame : pour une couleur, on y touche un organite, au doigt ou au clavier. */
  readonly field?: RefObject<HTMLElement | null>;
  /** À qui rendre le focus quand la fiche se ferme : le noyau qui l'a ouverte (F-12). */
  readonly returnFocus?: () => HTMLElement | null;
  /**
   * Le nuancier, passé par la lame : chargés à la demande, les réglages n'importent rien de ce que
   * le premier écran porte déjà (règle F-15), sinon il se couperait en morceaux plus lourds.
   */
  readonly Picker: typeof PigmentPicker;
}

/**
 * Les réglages de la lame (ADR 0150), ouverts depuis le menu du noyau : la couleur d'un organite
 * (on le touche sur la lame, puis on prend un des six pigments ou celle d'origine), ou le fond de
 * la lame (une coloration). Une fiche qui s'ouvre par-dessus le bas de l'écran, sur la légende, le
 * prochain pas et la file : la lame garde sa taille, et le choix s'y voit tout de suite
 * (propriétaire, 22/12/2026, « Oi », ADR 0152, décision 16). Elle passe par le seul dialogue du jeu
 * (F-12) : une phrase, la croix qui referme, Échap ; fermée, elle rend le focus au noyau. Pour une
 * couleur, elle laisse la lame libre (`modal` faux) : on y touche un organite, et Tab y passe ; un
 * toucher ailleurs la ferme d'abord.
 */
export function SlideTools(props: Props) {
  const { lang, look, panel, picked, onLook, onClose, Picker } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const closeLabel = t("action.close");
  const chosen = panel === "colors" ? picked : null;
  return (
    <Dialog
      veilClassName="veil veil-bottom slide-tools-veil"
      className="sheet slide-tools"
      testId="slide-tools"
      close={{ label: closeLabel, onClose }}
      modal={panel === "stain"}
      around={props.field}
      returnFocus={props.returnFocus}
    >
      {(titleId) => (
        <>
          <div className="slide-tools-head">
            <p className="slide-hint" id={titleId} role="status">
              {chosen === null
                ? t(panel === "stain" ? "slide.stainTitle" : "slide.colors.hint")
                : fillText(t("slide.colorOf"), { o: t(`organelle.${chosen}.name`) })}
            </p>
            {chosen !== null && (
              <button
                type="button"
                className="link-button"
                aria-pressed={look.wash[chosen] === undefined}
                data-testid="slide-color-original"
                onClick={() => {
                  onLook(withWash(look, chosen, null));
                }}
              >
                {t("slide.colorOriginal")}
              </button>
            )}
            <GlyphClose label={closeLabel} onClose={onClose} />
          </div>
          {chosen !== null && (
            <Picker
              lang={lang}
              labelledBy={titleId}
              picked={look.wash[chosen] ?? null}
              onPick={(pigment) => {
                onLook(withWash(look, chosen, pigment));
              }}
            />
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
        </>
      )}
    </Dialog>
  );
}
