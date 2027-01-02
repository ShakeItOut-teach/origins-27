import type { TextKey } from "@o27/data";
import { useEffect, useMemo, useRef } from "react";
import type { CapsulePace } from "../game/capsuleSteps";
import type { ChestLoot } from "../game/chestLoot";
import { heroLegend } from "../game/heroFacts";
import { summaryOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import { openingImages } from "../game/heroView";
import { showOpening } from "../game/openingDesk";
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
import { StageHead } from "./StageHead";
import { TakenLoot } from "./TakenLoot";
import "./CapsuleOpening.css";
import "./Hatch.css";
import "./Essence.css";

export function CapsuleOpening(props: {
  readonly reveals: readonly Reveal[];
  readonly taken?: ChestLoot | null;
  readonly pace?: CapsulePace | undefined;
  readonly lang: Lang;
  readonly returnFocus?: () => HTMLElement | null;
  readonly onClose: () => void;
}) {
  const { reveals, lang, taken = null, pace } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const total = reveals.length;
  const topRef = useRef<HTMLDivElement>(null);
  const leave = (): void => {
    if (taken !== null) sendLootFrom(taken, topRef.current);
    props.onClose();
  };
  const run = useCapsuleRun(reveals, leave, pace);
  const { steps } = run;
  const open = steps.moment === "open";
  const egg = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    for (const src of openingImages(reveals.map(({ hero }) => hero))) new Image().src = src;
  }, [reveals]);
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
  useEffect(() => {
    showOpening({ reveals, index: steps.index, over });
  }, [reveals, steps.index, over]);
  useEffect(
    () => () => {
      showOpening(null);
    },
    [],
  );
  const close = { label: t("action.close"), onClose: leave };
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
          <StageHead
            lang={lang}
            titleId={titleId}
            title={over ? t("hero.summaryTitle") : <FactView fact={head} />}
            legend={legend}
            entries={entries}
            close={close}
            top={topRef}
            note={!open && !over && <p>{t("hero.capsuleTap")}</p>}
          >
            {taken !== null && (
              <div className="hero-taken" data-testid="capsule-taken">
                <TakenLoot loot={taken} lang={lang} />
              </div>
            )}
          </StageHead>
          <p className="voice-only" role="status" data-testid="capsule-said">
            {open && !over && revealSaid(lang, reveal)}
          </p>
          {over ? (
            <CapsuleSummary reveals={reveals} lang={lang} onContinue={run.end} />
          ) : (
            <CapsuleScene
              key={steps.index}
              run={run}
              reveal={reveal}
              total={total}
              lang={lang}
              egg={egg}
              leads={pace !== undefined}
            />
          )}
        </>
      )}
    </Dialog>
  );
}
