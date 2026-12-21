import type { TextKey } from "@o27/data";
import { useEffect, useMemo, useReducer, useRef } from "react";
import { FIRST_STEP, capsuleStep, capsulesLeft } from "../game/capsuleSteps";
import type { CapsuleAction } from "../game/capsuleSteps";
import { noteGesture } from "../game/gestures";
import { capsuleFact, heroLegend, revealFacts, summaryFacts } from "../game/heroFacts";
import { summaryOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import { capsuleImage, heroImage, heroName } from "../game/heroView";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { HeroMedal } from "./HeroPlate";
import { RevealCard } from "./RevealCard";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { useLegend } from "../game/useLegend";
import "./CapsuleOpening.css";

interface Props {
  readonly reveals: readonly Reveal[];
  readonly lang: Lang;
  readonly onClose: () => void;
  readonly onSeeHeroes: () => void;
}

/** Une durée des jetons, en millisecondes (G-50 : jamais écrite ici). */
function tokenMs(name: string): number {
  const seconds = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(name),
  );
  return Number.isFinite(seconds) ? seconds * 1000 : 0;
}

/**
 * Le temps d'un pas « à la suite » : une capsule fermée s'ouvre vite (l'apparition), une carte
 * retournée se laisse lire le temps de deux victoires.
 */
function chainDelay(open: boolean): number {
  return open ? 2 * tokenMs("--dur-victory") : 2 * tokenMs("--dur-appear");
}

/**
 * Le bilan : les héros sortis (leurs noms restent écrits), puis les héros nouveaux, les étoiles,
 * les cellules, l'ambre et les accélérateurs gagnés, en icônes et en chiffres (G-60).
 */
function Summary({ reveals, lang, onSeeHeroes }: Omit<Props, "onClose">) {
  const t = (key: TextKey): string => translate(lang, key);
  const summary = summaryOf(reveals);
  return (
    <div className="capsule-summary" data-testid="capsule-summary">
      <ul className="capsule-summary-list">
        {summary.heroes.map((hero) => (
          <li key={hero}>
            <HeroMedal hero={hero} />
            <span>{heroName(lang, hero)}</span>
          </li>
        ))}
      </ul>
      <span className="reveal-facts">
        {summaryFacts(lang, summary).map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
      </span>
      <button
        type="button"
        className="button"
        data-testid="capsule-see-heroes"
        data-capsule-go
        onClick={onSeeHeroes}
      >
        {t("hero.seeHeroes")}
      </button>
    </div>
  );
}

/**
 * L'ouverture des coffres, une capsule d'œufs à la fois (ADR 0139 ; « on ouvre un coffre par un
 * coffre ») : la capsule s'ouvre, ce qui en sort se retourne, puis la suivante ; le bilan à la
 * fin. « À la suite » les enchaîne, chacune s'ouvrant quand même. Le contenu est déjà fixé par le
 * moteur : l'écran ne fait que le dévoiler. « Réduire les animations » coupe les mouvements.
 */
export function CapsuleOpening(props: Props) {
  const { reveals, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const total = reveals.length;
  const [steps, act] = useReducer(
    (current: typeof FIRST_STEP, action: CapsuleAction) => capsuleStep(current, action, total),
    FIRST_STEP,
  );
  useEffect(() => {
    if (!steps.chain || steps.done) return undefined;
    const timer = window.setTimeout(() => {
      act("tick");
    }, chainDelay(steps.open));
    return () => {
      window.clearTimeout(timer);
    };
  }, [steps]);
  // Les gravures sortent du réseau avant que la carte se retourne, pas après (vide sur un
  // réseau lent, surtout « à la suite ») : chacune est demandée dès l'ouverture de la fenêtre.
  useEffect(() => {
    const images = new Set([capsuleImage(true), ...reveals.map((one) => heroImage(one.hero))]);
    for (const src of images) new Image().src = src;
  }, [reveals]);
  // Le geste d'un pas s'éteint ou disparaît au pas suivant : le focus passe au geste du pas
  // nouveau (la capsule, « Suivant », le bilan), sinon à la fenêtre, jamais hors d'elle (F-12).
  // Un focus laissé ailleurs dans la fenêtre (la croix, le « ? ») n'est pas déplacé.
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = topRef.current?.closest<HTMLElement>('[role="dialog"]');
    if (panel === null || panel === undefined) return;
    const active = document.activeElement;
    const kept =
      active instanceof HTMLElement &&
      active !== panel &&
      panel.contains(active) &&
      !active.matches(":disabled, [data-capsule-go]");
    if (kept) return;
    (panel.querySelector<HTMLElement>("[data-capsule-go]:not(:disabled)") ?? panel).focus();
  }, [steps.index, steps.open, steps.done]);
  const reveal = reveals[steps.index];
  const left = capsulesLeft(steps, total);
  const arrival = reveal?.arrival === true;
  const head = useMemo(
    () => capsuleFact(lang, steps.index + 1, total, arrival),
    [lang, steps.index, total, arrival],
  );
  const legend = useLegend("legendCapsule");
  const shown = legend.open;
  const entries = useMemo(() => {
    if (!shown) return [];
    if (steps.done || reveal === undefined)
      return heroLegend(lang, summaryFacts(lang, summaryOf(reveals)));
    return heroLegend(lang, [head, ...(steps.open ? revealFacts(lang, reveal) : [])]);
  }, [shown, lang, steps.done, steps.open, reveal, reveals, head]);
  return (
    <Dialog
      veilClassName="veil capsule-veil"
      className="capsule-stage"
      testId="capsule-opening"
      close={{ label: t("action.close"), onClose: props.onClose }}
    >
      {(titleId) => (
        <>
          <div ref={topRef} className="capsule-top">
            <h2 id={titleId} className="hero-caps">
              {steps.done ? t("hero.summaryTitle") : <FactView fact={head} />}
            </h2>
            <LegendButton legend={legend} label={t("legend.open")} />
            <GlyphClose label={t("action.close")} onClose={props.onClose} />
          </div>
          <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
            {!steps.open && !steps.done && <p>{t("hero.capsuleTap")}</p>}
          </IconLegend>
          {steps.done || reveal === undefined ? (
            <Summary reveals={reveals} lang={lang} onSeeHeroes={props.onSeeHeroes} />
          ) : (
            <div className={`capsule-scene${steps.open ? " is-open" : ""}`} key={steps.index}>
              <button
                type="button"
                className="capsule-egg"
                aria-label={t("hero.capsuleOpen")}
                data-testid="capsule-egg"
                data-capsule-go
                disabled={steps.open}
                onClick={() => {
                  noteGesture("heroCapsule");
                  act("open");
                }}
              >
                <img src={capsuleImage(steps.open)} alt="" />
              </button>
              {steps.open && <RevealCard reveal={reveal} lang={lang} />}
              {steps.open && !steps.chain && (
                <div className="hero-actions">
                  <button
                    type="button"
                    className="button"
                    data-testid="capsule-next"
                    data-capsule-go
                    onClick={() => {
                      act("next");
                    }}
                  >
                    {left > 0 ? t("hero.next") : t("hero.summary")}
                  </button>
                  {left > 1 && (
                    <button
                      type="button"
                      className="button button-quiet"
                      data-testid="capsule-chain"
                      onClick={() => {
                        noteGesture("heroChain");
                        act("chain");
                      }}
                    >
                      {fillText(t("hero.chain"), { n: String(left) })}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
