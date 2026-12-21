import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { noteGesture } from "../game/gestures";
import { onReducedMotionChange, reducedMotion } from "../game/motion";
import { battleDetail, detailIcons, detailRules } from "../game/battleDetail";
import { SIDE_ICON } from "../game/cutIcons";
import { factIcons, legendOf, line } from "../game/facts";
import { reportAgo, reportHead } from "../game/reportFacts";
import type { BattleReport } from "../game/reportText";
import { stepAt, storyOf } from "../game/story";
import { STEP_ICON, storyFacts } from "../game/storyText";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { BattleDetail } from "./BattleDetail";
import { FactView } from "./FactView";
import { useLegend } from "../game/useLegend";
import { IconLegend, LegendButton } from "./IconLegend";
import { BattleFoeAt } from "./BattleFoeAt";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { StoryNext } from "./StoryNext";
import type { StoryActions } from "./StoryNext";
import { StoryPlate } from "./StoryPlate";
import "./Story.css";

interface Props extends StoryActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: BattleReport;
  readonly onClose: () => void;
}

/**
 * Un récit (ADR 0144) : le combat d'un rapport en quatre images, jouées comme des histoires.
 * Une barre par image ; chaque image reste le temps de la lire (`--dur-story`), puis la suivante
 * vient. Les flèches reviennent ou avancent. Le détail chiffré est replié dessous ; l'ouvrir
 * arrête le défilement, comme « réduire les animations », qui le coupe tout à fait.
 */
export function StoryReader({ state, lang, report, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  // Le récit d'un rapport ne change pas pendant qu'on le lit : calculé une fois.
  const [story] = useState(() => storyOf(state, report, report.battle));
  const [detail] = useState(() => battleDetail(lang, state, report));
  const legend = useLegend("legendStory");
  const [index, setIndex] = useState(0);
  const [reading, setReading] = useState(false);
  // Le joueur a pris la main par une flèche : le récit ne tourne plus seul (F-11).
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(reducedMotion);
  const ended = useRef(false);
  const count = story.steps.length;
  const step = story.steps[index] ?? "approach";
  const last = index === count - 1;
  const go = (to: number): void => {
    setIndex(stepAt(to, count));
  };

  useEffect(() => onReducedMotionChange(setStill), []);
  useEffect(() => {
    noteGesture("storyRead");
  }, []);
  useEffect(() => {
    if (!last || ended.current) return;
    ended.current = true;
    noteGesture("storyEnd");
  }, [last]);

  const playing = !still && !reading && !held && !legend.open && !last;
  const facts = storyFacts(lang, state, report, story, step);
  const head = reportHead(lang, state, report);
  // La légende nomme chaque icône de l'écran : celles de toutes les images, et du détail (G-60).
  // Elle ne se calcule qu'ouverte (F-16).
  const entries = legend.open
    ? legendOf(lang, [
        ...factIcons([
          head,
          ...story.steps.flatMap((each) => storyFacts(lang, state, report, story, each)),
        ]),
        ...story.steps.map((each) => line(STEP_ICON[each])),
        line("table"),
        line(SIDE_ICON[story.foe.camp]),
        ...(report.battle.foeAt === undefined ? [] : [line("place")]),
        ...detailIcons(detail),
      ])
    : [];
  return (
    <Dialog
      veilClassName="veil story-veil"
      className="story"
      testId="story-reader"
      close={{ label: t("action.close"), onClose }}
    >
      {(titleId) => (
        <>
          <StoryBars
            count={count}
            index={index}
            playing={playing}
            onEnd={() => {
              go(index + 1);
            }}
          />
          <header className="story-head">
            <div>
              <h2 id={titleId}>
                <FactView fact={head} />
              </h2>
              <FactView className="story-when" fact={reportAgo(lang, state, report.at)} />
            </div>
            <LegendButton legend={legend} label={t("legend.open")} />
            <GlyphClose label={t("action.close")} onClose={onClose} />
          </header>
          <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
            {(legend.open ? detailRules(lang, report.battle, detail.simulated) : []).map((rule) => (
              <p key={rule}>{rule}</p>
            ))}
          </IconLegend>
          <StoryPlate
            lang={lang}
            report={report}
            story={story}
            index={index}
            onGo={(to) => {
              setHeld(true);
              go(to);
            }}
          />
          <div className="story-legend" aria-live="polite" data-testid="story-legend">
            <p className="story-step">
              <FactView
                fact={{ label: t(`story.step.${step}`), parts: [{ icon: line(STEP_ICON[step]) }] }}
              />
              <span className="voice-only">
                {fillText(t("story.position"), { i: index + 1, n: count })}
              </span>
            </p>
            {facts.map((fact) => (
              <FactView key={fact.label} fact={fact} className="story-fact" />
            ))}
          </div>
          <details
            className="story-detail"
            onToggle={(event) => {
              const open = event.currentTarget.open;
              setReading(open);
              if (open) noteGesture("storyDetail");
            }}
          >
            <summary data-testid="story-detail">
              <FactView fact={{ label: t("story.detail"), parts: [{ icon: line("table") }] }} />
            </summary>
            <div className="story-detail-body">
              <BattleFoeAt
                lang={lang}
                battle={report.battle}
                at={report.at}
                onClose={onClose}
                quiet
              />
              <BattleDetail
                lang={lang}
                detail={detail}
                mine={report.battle.mine}
                foe={story.foe.camp}
              />
            </div>
          </details>
          <StoryNext state={state} lang={lang} report={report} onClose={onClose} {...actions} />
        </>
      )}
    </Dialog>
  );
}

/** Une barre par image : vue, en cours (elle se remplit le temps de la lire), à venir. */
function StoryBars(props: {
  readonly count: number;
  readonly index: number;
  readonly playing: boolean;
  readonly onEnd: () => void;
}) {
  const { count, index, playing, onEnd } = props;
  return (
    <ol className="story-bars" aria-hidden="true">
      {Array.from({ length: count }, (_, at) => (
        <li key={at} className={at < index ? "is-seen" : at === index ? "is-now" : ""}>
          {at === index && (
            <span
              key={index}
              className={playing ? "is-playing" : "is-held"}
              onAnimationEnd={onEnd}
            />
          )}
        </li>
      ))}
    </ol>
  );
}
