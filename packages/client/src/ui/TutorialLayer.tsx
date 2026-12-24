import type { TextKey } from "@o27/data";
import { tutorialText } from "../game/tutorial";
import { bandStep, chapterNumeral } from "../game/tutorialRun";
import type { Band } from "../game/tutorialRun";
import { rewardGains } from "../game/tutorialReward";
import type { TutorialReward } from "../game/tutorialReward";
import type { TutorialView } from "../game/useTutorial";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { KnowFacts } from "./OnDemandViews";
import { ResourceIcon } from "./icons";
import { TutorialGuide } from "./TutorialGuide";
import "./TutorialLayer.css";

type Translate = (key: TextKey) => string;

/**
 * L'objectif du tuto en cours : le chapitre, les gestes, l'objectif, « Passer ». Il se lit dans le
 * repère « Tuto en cours » de la barre du haut (ui/ScreenNotes.tsx), qui s'ouvre de lui-même à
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
  const { step, total } = bandStep(band);
  return (
    <section className="tuto-band" data-testid="tuto-band">
      <p className="tuto-kicker">
        <span>{fillText(t("tuto.kicker"), { n: chapterNumeral(band.chapter) })}</span>
        <span
          className="tuto-marks"
          role="img"
          aria-label={fillText(t(band.taps === null ? "tuto.steps" : "tuto.stepsTaps"), {
            n: step,
            m: total,
            ...band.taps,
          })}
        >
          {band.taps === null
            ? fillText(t("tuto.taps"), { n: step, m: total })
            : fillText(t("tuto.taps"), { n: band.taps.done, m: band.taps.of })}
        </span>
      </p>
      <p className="tuto-goal">{tutorialText(t(goal), t)}</p>
      <div className="tuto-band-actions">
        {onSkipAll !== null && (
          <button
            type="button"
            className="button button-quiet button-small tuto-skip-all"
            data-testid="tuto-skip-all"
            aria-description={t("tuto.skipAllHint")}
            title={t("tuto.skipAllHint")}
            onClick={onSkipAll}
          >
            {t("tuto.skipAll")}
          </button>
        )}
        <button
          type="button"
          className="button button-quiet button-small"
          data-testid="tuto-skip"
          onClick={onSkip}
        >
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

function rewardWords(t: Translate, { id, loot }: TutorialReward): string {
  const gains = rewardGains({ id, loot }).map(({ resource, amount }) =>
    fillText(t("tuto.gain"), { n: amount, name: t(`resource.${resource}`) }),
  );
  return [t(`tuto.${id}.title`), t("tuto.reward"), ...gains].join(", ");
}

/**
 * Les tutos à l'écran : « À savoir » quand c'est fait (l'objectif est dans les repères du haut).
 * Le cadre du geste à faire n'est pas dessiné ici : il est posé sur l'élément lui-même
 * (ADR 0092, `game/tutorialFrame.ts`) ; sa bactérie, touchée, file à la nage (ADR 0137). Rien ne bloque : « Passer » est toujours là, « À savoir »
 * s'efface au premier toucher.
 */
export function TutorialLayer({ t, lang, view }: { t: Translate; lang: Lang; view: TutorialView }) {
  const know = view.session.know;
  const text: TextKey | null = know === null ? null : `tuto.${know.id}.know`;
  return (
    <>
      <TutorialGuide />
      <div className="tuto-live" aria-live="polite">
        {text !== null && (
          <aside className="tuto-know" data-tuto-know="" data-testid="tuto-know">
            <p className="tuto-kicker">
              <LineIcon name="done" size={20} />
              {t("tuto.done")}
            </p>
            {know !== null && <KnowFacts lang={lang} id={know.id} />}
            <p className="tuto-know-text">{tutorialText(t(text), t)}</p>
            <button
              type="button"
              className="button button-quiet button-small"
              data-testid="tuto-got-it"
              onClick={view.gotIt}
            >
              {t("tuto.gotIt")}
            </button>
            {view.reward !== null && <TutorialGains t={t} reward={view.reward} />}
          </aside>
        )}
      </div>
      <div className="voice-only" role="status" data-testid="tuto-reward-voice">
        {know === null && view.reward !== null && rewardWords(t, view.reward)}
      </div>
    </>
  );
}
