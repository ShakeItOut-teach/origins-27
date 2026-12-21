import type { OrderResult, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import { useEffect, useMemo, useRef, useState } from "react";
import { FOCUSABLE } from "../game/dialogFocus";
import { noteGesture } from "../game/gestures";
import { levelFact, roleFact, sheetLegend } from "../game/heroFacts";
import { fillText } from "../game/researchTree";
import { heroName, rarityName, rarityOf } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { DevourPick, DevourPreview } from "./HeroDevour";
import { HeroPlate, HeroStars } from "./HeroPlate";
import { HeroSheetBody } from "./HeroSheetBody";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { useLegend } from "../game/useLegend";
import { LineIcon } from "./LineIcon";
import "./HeroSheet.css";

const DIALOG = '[role="dialog"]';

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

/**
 * Le titre de la fiche, selon l'étape : pour le héros, sa rareté (son nom) et son rôle en icônes.
 * Le nom du héros, écrit en grand sous sa planche, est aussi lu dans le titre : c'est lui qui
 * distingue une fiche d'une autre pour un lecteur d'écran (F-12).
 */
function Head(props: Props & { readonly step: Step }) {
  const t = (key: TextKey): string => translate(props.lang, key);
  if (props.step.kind === "pick") return <>{t("hero.devourPick")}</>;
  if (props.step.kind === "preview") return <>{t("hero.devourPreview")}</>;
  return (
    <span className="hero-sheet-title">
      <span className="hero-sheet-sr">{heroName(props.lang, props.hero)}</span>
      {rarityName(props.lang, rarityOf(props.hero))}
      <FactView fact={roleFact(props.lang, props.hero)} />
    </span>
  );
}

/** Le héros lui-même : sa planche, son niveau, ses étoiles, puis ce qu'on en fait. */
function HeroOverview(props: Props & { readonly onDevour: () => void }) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  return (
    <>
      <HeroPlate hero={hero} lang={lang} size="big" unknown={owned === undefined} />
      <div className="hero-title">
        <strong>{heroName(lang, hero)}</strong>
        {owned !== undefined && (
          <>
            <FactView fact={levelFact(lang, owned.level, HEROES.maxLevel)} />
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
  const legend = useLegend("legendHeroSheet");
  const shown = legend.open;
  const eaten = step.kind === "preview" ? step.eaten : null;
  const entries = useMemo(
    () => (shown ? sheetLegend(lang, state, hero, step.kind, eaten) : []),
    [shown, lang, state, hero, step.kind, eaten],
  );
  const toHero = (): void => {
    setStep({ kind: "hero" });
  };
  // D'une étape à l'autre, le bouton touché disparaît : le focus passe au premier geste de
  // l'étape nouvelle, jamais hors de la fiche (F-12). À l'ouverture, Dialog le pose déjà.
  const stepRef = useRef<HTMLDivElement>(null);
  const shownKind = useRef(step.kind);
  useEffect(() => {
    if (shownKind.current === step.kind) return;
    shownKind.current = step.kind;
    const box = stepRef.current;
    const target = box?.querySelector<HTMLElement>(FOCUSABLE) ?? box?.closest<HTMLElement>(DIALOG);
    target?.focus();
  }, [step.kind]);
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
                className="glyph-button hero-back"
                aria-label={t("hero.back")}
                onClick={toHero}
              >
                <LineIcon name="previous" />
              </button>
            )}
            <h2 id={titleId} className="hero-caps">
              <Head {...props} step={step} />
            </h2>
            <LegendButton legend={legend} label={t("legend.open")} />
            <GlyphClose label={t("action.close")} onClose={props.onClose} />
          </div>
          <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
            {step.kind === "hero" && (
              <p>{fillText(t("hero.cellsStars"), { stars: HEROES.maxStars })}</p>
            )}
          </IconLegend>
          <div ref={stepRef} className="hero-sheet-step">
            <StepBody {...props} step={step} setStep={setStep} />
          </div>
        </>
      )}
    </Dialog>
  );
}

/** Le corps de l'étape : le héros, le choix du dévoré, ou l'aperçu avant et après. */
function StepBody(props: Props & { readonly step: Step; readonly setStep: (step: Step) => void }) {
  const { state, lang, hero, step, setStep } = props;
  const toPick = (): void => {
    setStep({ kind: "pick" });
  };
  if (step.kind === "pick")
    return (
      <DevourPick
        heroes={state.heroes}
        lang={lang}
        eater={hero}
        onPick={(eaten) => {
          noteGesture("heroDevourPreview");
          setStep({ kind: "preview", eaten });
        }}
      />
    );
  if (step.kind === "preview")
    return (
      <DevourPreview
        heroes={state.heroes}
        lang={lang}
        eater={hero}
        eaten={step.eaten}
        send={props.send}
        onDone={() => {
          setStep({ kind: "hero" });
        }}
        onOther={toPick}
      />
    );
  return <HeroOverview {...props} onDevour={toPick} />;
}
