import type { OrderResult, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import { useEffect, useMemo, useRef, useState } from "react";
import { FOCUSABLE } from "../game/dialogFocus";
import { noteGesture } from "../game/gestures";
import { levelFact, roleFact } from "../game/heroFacts";
import { experienceNotes } from "../game/heroGrowthFacts";
import { sheetLegend } from "../game/heroGrowthLegend";
import { mealIsOff } from "../game/heroMeals";
import { heroName, rarityName, rarityOf } from "../game/heroView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { DevourPick, DevourPreview } from "./HeroDevour";
import { HeroOverview } from "./HeroOverview";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { useLegend } from "../game/useLegend";
import { useSettled } from "../game/useSettled";
import { isVisible } from "../game/unlock";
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
      <span className="voice-only">{heroName(props.lang, props.hero)}</span>
      {rarityName(props.lang, rarityOf(props.hero))}
      <FactView fact={roleFact(props.lang, props.hero)} />
    </span>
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
  const [fed, setFed] = useState(false);
  const [said, setSaid] = useState("");
  const ready = useSettled(`${step.kind}-${String(state.heroes.owned[hero]?.stars ?? 0)}`);
  if (step.kind === "preview" && mealIsOff(state, hero, step.eaten)) setStep({ kind: "pick" });
  const legend = useLegend("legendHeroSheet");
  const shown = legend.open;
  const eaten = step.kind === "preview" ? step.eaten : null;
  const entries = useMemo(
    () => (shown ? sheetLegend(lang, state, hero, step.kind, eaten) : []),
    [shown, lang, state, hero, step.kind, eaten],
  );
  const toPick = (): void => {
    setStep({ kind: "pick" });
  };
  const toHero = (): void => {
    setFed(false);
    setStep({ kind: "hero" });
  };
  const onFed = (level: number): void => {
    toHero();
    setFed(true);
    setSaid(levelFact(lang, level, HEROES.maxLevel).label);
  };
  // D'une étape à l'autre, le bouton touché disparaît : le focus passe au premier geste de
  // l'étape nouvelle, jamais hors de la fiche (F-12). À l'ouverture, Dialog le pose déjà.
  const stepRef = useRef<HTMLDivElement>(null);
  const shownKind = useRef(step.kind);
  useEffect(() => {
    if (shownKind.current === step.kind) return;
    shownKind.current = step.kind;
    const box = stepRef.current;
    const dialog = box?.closest<HTMLElement>(DIALOG);
    const first = step.kind === "preview" ? null : box?.querySelector<HTMLElement>(FOCUSABLE);
    const target = first ?? dialog;
    target?.focus({ preventScroll: true });
    dialog?.scrollTo(0, 0);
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
                onClick={step.kind === "preview" ? toPick : toHero}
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
            {step.kind === "hero" ? (
              <GrowthNotes state={state} lang={lang} hero={hero} />
            ) : (
              <p>{fillText(t("hero.helpDevour"), { n: HEROES.devourLevelDivisor })}</p>
            )}
          </IconLegend>
          <div ref={stepRef} className="hero-sheet-step">
            <StepBody
              {...props}
              step={step}
              setStep={setStep}
              fed={fed}
              ready={ready}
              onFed={onFed}
              onSaid={setSaid}
            />
          </div>
          <p className="voice-only" role="status" data-testid="hero-said">
            {said}
          </p>
        </>
      )}
    </Dialog>
  );
}

function GrowthNotes({ state, lang, hero }: Pick<Props, "state" | "lang" | "hero">) {
  if (state.heroes.owned[hero] === undefined || !isVisible("heroGrowth", state.tier)) return null;
  return (
    <>
      {experienceNotes(lang, state.tier).map((note) => (
        <p key={note}>{note}</p>
      ))}
      <p>{translate(lang, "hero.helpForce")}</p>
    </>
  );
}

/** Le corps de l'étape : le héros, le choix du dévoré, ou l'aperçu avant et après. */
function StepBody(
  props: Props & {
    readonly step: Step;
    readonly setStep: (step: Step) => void;
    readonly fed: boolean;
    readonly ready: () => boolean;
    readonly onFed: (level: number) => void;
    readonly onSaid: (said: string) => void;
  },
) {
  const { state, lang, hero, step, setStep } = props;
  if (step.kind === "pick")
    return (
      <DevourPick
        state={state}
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
        state={state}
        lang={lang}
        eater={hero}
        eaten={step.eaten}
        send={props.send}
        ready={props.ready}
        onDone={props.onFed}
      />
    );
  return (
    <HeroOverview
      {...props}
      onDevour={() => {
        setStep({ kind: "pick" });
      }}
    />
  );
}
