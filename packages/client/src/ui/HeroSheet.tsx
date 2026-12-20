import type { OrderResult, PlayerState } from "@o27/core";
import { HEROES, HERO_ROLE_KEYS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { heroName, rarityName, rarityOf } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { DevourPick, DevourPreview } from "./HeroDevour";
import { HeroPlate, HeroStars } from "./HeroPlate";
import { HeroSheetBody } from "./HeroSheetBody";
import { LineIcon } from "./LineIcon";
import "./HeroSheet.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly onClose: () => void;
  readonly onChests: () => void;
}

/** Ce que montre la fiche : le héros, le choix du dévoré, ou l'aperçu avant et après. */
type Step =
  | { readonly kind: "hero" }
  | { readonly kind: "pick" }
  | { readonly kind: "preview"; readonly eaten: HeroId };

/** Le titre de la fiche, selon l'étape. */
function headOf(props: Props, step: Step): string {
  const t = (key: TextKey): string => translate(props.lang, key);
  if (step.kind === "pick") return t("hero.devourPick");
  if (step.kind === "preview") return t("hero.devourPreview");
  return t("hero.sheetHead")
    .replace("{rarity}", rarityName(props.lang, rarityOf(props.hero)))
    .replace("{role}", t(HERO_ROLE_KEYS[HEROES.heroes[props.hero].role]));
}

/** Le héros lui-même : sa planche, son niveau, ses étoiles, puis ce qu'on en fait. */
function HeroOverview(props: Props & { readonly onDevour: () => void }) {
  const { state, lang, hero } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.heroes.owned[hero];
  return (
    <>
      <HeroPlate hero={hero} lang={lang} size="big" unknown={owned === undefined} />
      <div className="hero-title">
        <strong>{heroName(lang, hero)}</strong>
        {owned === undefined ? (
          <span className="hero-level-tag">{t("hero.notFound")}</span>
        ) : (
          <>
            <span className="hero-level-tag">
              {t("hero.levelOf")
                .replace("{n}", String(owned.level))
                .replace("{max}", String(HEROES.maxLevel))}
            </span>
            <HeroStars stars={owned.stars} lang={lang} />
          </>
        )}
      </div>
      <HeroSheetBody
        state={state}
        lang={lang}
        hero={hero}
        send={props.send}
        onDevour={props.onDevour}
        onChests={props.onChests}
      />
    </>
  );
}

/**
 * La fiche d'un héros (ADR 0139), qui monte du bas : sa planche, son niveau et ses étoiles, ce
 * qu'il donne à chaque place, puis placer, monter et dévorer. Dévorer passe par deux temps : le
 * choix, puis l'aperçu avant et après qui demande de confirmer (règle F-13).
 */
export function HeroSheet(props: Props) {
  const { state, lang, hero } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const [step, setStep] = useState<Step>({ kind: "hero" });
  const toHero = (): void => {
    setStep({ kind: "hero" });
  };
  return (
    <Dialog
      veilClassName="veil veil-bottom"
      className="sheet hero-sheet"
      testId="hero-sheet"
      close={{ label: t("action.close"), onClose: props.onClose }}
    >
      {(titleId) => (
        <>
          <div className="hero-sheet-head">
            {step.kind !== "hero" && (
              <button
                type="button"
                className="hero-round"
                aria-label={t("hero.back")}
                onClick={toHero}
              >
                <LineIcon name="previous" size={20} />
              </button>
            )}
            <h2 id={titleId} className="hero-caps">
              {headOf(props, step)}
            </h2>
            <button
              type="button"
              className="hero-round"
              aria-label={t("action.close")}
              onClick={props.onClose}
            >
              <LineIcon name="close" size={20} />
            </button>
          </div>
          {step.kind === "pick" && (
            <DevourPick
              heroes={state.heroes}
              lang={lang}
              eater={hero}
              onPick={(eaten) => {
                noteGesture("heroDevourPreview");
                setStep({ kind: "preview", eaten });
              }}
            />
          )}
          {step.kind === "preview" && (
            <DevourPreview
              heroes={state.heroes}
              lang={lang}
              eater={hero}
              eaten={step.eaten}
              send={props.send}
              onDone={toHero}
              onOther={() => {
                setStep({ kind: "pick" });
              }}
            />
          )}
          {step.kind === "hero" && (
            <HeroOverview
              {...props}
              onDevour={() => {
                setStep({ kind: "pick" });
              }}
            />
          )}
        </>
      )}
    </Dialog>
  );
}
