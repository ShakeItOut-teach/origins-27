import type { TextKey } from "@o27/data";
import { fillText } from "../game/researchTree";
import { tutorialText } from "../game/tutorial";
import { ARROW, RING_PAD, arrowOf, bandMarks, chapterNumeral } from "../game/tutorialRun";
import type { Band, Ring } from "../game/tutorialRun";
import { rewardGains } from "../game/tutorialReward";
import type { TutorialReward } from "../game/tutorialReward";
import type { TutorialView } from "../game/useTutorial";
import { ResourceIcon } from "./icons";
import "./TutorialLayer.css";

type Translate = (key: TextKey) => string;

/**
 * L'objectif du tuto en cours : le chapitre, les gestes, l'objectif, « Passer ». Il se lit dans le
 * repère « Tuto en cours » de la colonne de gauche (ui/ScreenNotes.tsx), qui s'ouvre de lui-même à
 * chaque nouvel objectif.
 */
export function TutorialBand({
  t,
  band,
  onSkip,
  onSkipAll,
}: {
  t: Translate;
  band: Band;
  onSkip: () => void;
  onSkipAll: (() => void) | null;
}) {
  const goal: TextKey = `tuto.${band.id}.goal`;
  const { marks, step } = bandMarks(band, { done: t("tuto.markDone"), left: t("tuto.markLeft") });
  return (
    <section className="tuto-band" data-testid="tuto-band">
      <div className="tuto-band-text">
        <p className="tuto-kicker">
          <span>{fillText(t("tuto.kicker"), { n: chapterNumeral(band.chapter) })}</span>
          <span
            className="tuto-marks"
            role="img"
            aria-label={fillText(t("tuto.steps"), { n: step, m: band.total })}
          >
            {band.taps === null
              ? marks
              : fillText(t("tuto.taps"), { n: band.taps.done, m: band.taps.of })}
          </span>
        </p>
        <p className="tuto-goal" aria-live="polite">
          {tutorialText(t(goal), t)}
        </p>
      </div>
      <div className="tuto-band-actions">
        {onSkipAll !== null && (
          <button
            type="button"
            className="tuto-skip tuto-skip-all"
            data-testid="tuto-skip-all"
            aria-description={t("tuto.skipAllHint")}
            title={t("tuto.skipAllHint")}
            onClick={onSkipAll}
          >
            {t("tuto.skipAll")}
          </button>
        )}
        <button type="button" className="tuto-skip" data-testid="tuto-skip" onClick={onSkip}>
          {t("tuto.skip")}
        </button>
      </div>
    </section>
  );
}

/** La récompense d'un tuto fini pour la première fois (ADR 0070), sous « À savoir ». */
function TutorialGains({ t, reward }: { t: Translate; reward: TutorialReward }) {
  return (
    <p className="tuto-reward" data-testid="tuto-reward">
      <span className="tuto-reward-label">{t("tuto.reward")}</span>
      {rewardGains(reward).map(({ resource, amount }) => (
        <span key={resource} className="tuto-gain">
          <ResourceIcon id={resource} />
          {fillText(t("tuto.gain"), { n: amount, name: t(`resource.${resource}`) })}
        </span>
      ))}
    </p>
  );
}

/** L'anneau et la flèche gravée : ils ne captent aucun toucher, tout reste jouable. */
function TutorialRing({ ring }: { ring: Ring }) {
  const arrow = arrowOf(ring, ring.room);
  const box = `0 0 ${String(ARROW.width)} ${String(ARROW.height)}`;
  const tone = ring.plate ? " is-plate" : "";
  return (
    <>
      <div
        className={`tuto-ring${tone}`}
        data-testid="tuto-ring"
        data-plate={ring.plate}
        aria-hidden="true"
        style={{
          top: ring.top - RING_PAD,
          left: ring.left - RING_PAD,
          width: ring.width + RING_PAD * 2,
          height: ring.height + RING_PAD * 2,
        }}
      />
      {arrow !== null && (
        <svg
          className={`tuto-arrow${tone}`}
          data-testid="tuto-arrow"
          width={ARROW.width}
          height={ARROW.height}
          viewBox={box}
          aria-hidden="true"
          style={{
            top: arrow.top,
            left: arrow.left,
            transform: `rotate(${String(arrow.turn)}deg)`,
          }}
        >
          <path d="M4 13 H54" />
          <path d="M44 4 L58 13 L44 22" />
          <path d="M4 7 L11 13 L4 19" />
          <path d="M11 7 L18 13 L11 19" />
        </svg>
      )}
    </>
  );
}

/**
 * Les tutos à l'écran : l'anneau sur le geste à faire, et « À savoir » quand c'est fait
 * (l'objectif est dans la colonne de gauche). Rien ne bloque : « Passer » est toujours là,
 * « À savoir » s'efface au premier toucher.
 */
export function TutorialLayer({ t, view }: { t: Translate; view: TutorialView }) {
  const know = view.session.know;
  const text: TextKey | null = know === null ? null : `tuto.${know.id}.know`;
  return (
    <>
      {view.ring !== null && <TutorialRing ring={view.ring} />}
      {text !== null && (
        <aside className="tuto-know" data-tuto-know="" data-testid="tuto-know" aria-live="polite">
          <p className="tuto-kicker">{t("tuto.done")}</p>
          <p className="tuto-know-text">{tutorialText(t(text), t)}</p>
          <button
            type="button"
            className="tuto-got-it"
            data-testid="tuto-got-it"
            onClick={view.gotIt}
          >
            {t("tuto.gotIt")}
          </button>
          {view.reward !== null && <TutorialGains t={t} reward={view.reward} />}
        </aside>
      )}
    </>
  );
}
