import type { TextKey } from "@o27/data";
import { useEffect, useMemo, useRef } from "react";
import type { ChestLoot } from "../game/chestLoot";
import { heroLegend } from "../game/heroFacts";
import { summaryOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import { capsuleImage, heroImage } from "../game/heroView";
import { capsuleFact, revealLegend, summaryLegend } from "../game/revealFacts";
import { revealSaid } from "../game/revealWords";
import { sendLootFrom } from "../game/lootFlight";
import { takenLegend } from "../game/takenLoot";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useCapsuleRun } from "../game/useCapsuleRun";
import { useLegend } from "../game/useLegend";
import { CapsuleScene } from "./CapsuleScene";
import { CapsuleSummary } from "./CapsuleSummary";
import { Dialog } from "./Dialog";
import { FactView } from "./FactView";
import { GlyphClose } from "./GlyphClose";
import { IconLegend, LegendButton } from "./IconLegend";
import { TakenLoot } from "./TakenLoot";
import "./CapsuleOpening.css";
import "./Hatch.css";
import "./Essence.css";

export function CapsuleOpening(props: {
  readonly reveals: readonly Reveal[];
  readonly taken?: ChestLoot | null;
  readonly lang: Lang;
  readonly returnFocus?: () => HTMLElement | null;
  readonly onClose: () => void;
  readonly onSeeHeroes: () => void;
}) {
  const { reveals, lang, taken = null } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const total = reveals.length;
  const run = useCapsuleRun(reveals);
  const { steps } = run;
  const open = steps.moment === "open";
  const egg = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const images = new Set([capsuleImage(true), ...reveals.map((one) => heroImage(one.hero))]);
    for (const src of images) new Image().src = src;
  }, [reveals]);
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = topRef.current?.closest<HTMLElement>('[role="dialog"]');
    if (panel === null || panel === undefined) return;
    const active = document.activeElement;
    const kept =
      active instanceof HTMLElement &&
      active !== panel &&
      panel.contains(active) &&
      !active.matches(":disabled, [data-capsule-go], [data-testid=capsule-anywhere]");
    if (kept) return;
    (panel.querySelector<HTMLElement>("[data-capsule-go]:not(:disabled)") ?? panel).focus();
  }, [steps.index, open, steps.done]);
  const reveal = reveals[steps.index];
  const arrival = reveal?.arrival === true;
  const head = useMemo(
    () => capsuleFact(lang, steps.index + 1, total, arrival),
    [lang, steps.index, total, arrival],
  );
  const legend = useLegend("legendCapsule");
  const shown = legend.open;
  const entries = useMemo(() => {
    if (!shown) return [];
    const loot = takenLegend(lang, taken);
    if (steps.done || reveal === undefined)
      return [...loot, ...summaryLegend(lang, summaryOf(reveals))];
    return [...loot, ...(open ? revealLegend(lang, head, reveal) : heroLegend(lang, [head]))];
  }, [shown, lang, taken, steps.done, open, reveal, reveals, head]);
  const over = steps.done || reveal === undefined;
  const leave = (then: () => void) => (): void => {
    if (taken !== null) sendLootFrom(taken, topRef.current);
    then();
  };
  const close = { label: t("action.close"), onClose: leave(props.onClose) };
  return (
    <Dialog
      veilClassName="veil capsule-veil"
      className={`capsule-stage${over ? " is-over" : ""}`}
      testId="capsule-opening"
      close={close}
      initialFocus={egg}
      returnFocus={props.returnFocus}
    >
      {(titleId) => (
        <>
          <div ref={topRef} className="capsule-top">
            <h2 id={titleId} className="hero-caps">
              {over ? t("hero.summaryTitle") : <FactView fact={head} />}
            </h2>
            <LegendButton legend={legend} label={t("legend.open")} />
            <GlyphClose {...close} />
            <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
              {!open && !over && <p>{t("hero.capsuleTap")}</p>}
            </IconLegend>
            {taken !== null && (
              <div className="hero-taken" data-testid="capsule-taken">
                <TakenLoot loot={taken} lang={lang} />
              </div>
            )}
          </div>
          <p className="voice-only" role="status" data-testid="capsule-said">
            {open && !over && revealSaid(lang, reveal)}
          </p>
          {over ? (
            <CapsuleSummary reveals={reveals} lang={lang} onSeeHeroes={leave(props.onSeeHeroes)} />
          ) : (
            <CapsuleScene
              key={steps.index}
              run={run}
              reveal={reveal}
              total={total}
              lang={lang}
              egg={egg}
            />
          )}
        </>
      )}
    </Dialog>
  );
}
