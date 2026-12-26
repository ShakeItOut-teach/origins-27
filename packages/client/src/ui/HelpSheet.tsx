import { useState } from "react";
import { chapterNameKey } from "@o27/data";
import type { PlayerState } from "@o27/core";
import type { Faq, FaqId, TextKey, TutorialId } from "@o27/data";
import { faqGesture, headerShowsPower, helpChapters, helpFaqs } from "../game/help";
import type { HelpChapter } from "../game/help";
import { noteGesture } from "../game/gestures";
import { tutorialText } from "../game/tutorial";
import type { TutorialMemory } from "../game/tutorial";
import { chapterNumeral } from "../game/roman";
import { legendOf, line } from "../game/facts";
import { purseLegend } from "../game/starList";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { GoMark } from "./GoMark";
import { HelpFold } from "./HelpFold";
import { HelpTutorialRow } from "./HelpTutorialRow";
import { ScreenLegend } from "./ScreenLegend";
import { SheetFrame } from "./SheetFrame";
import "./HelpSheet.css";

type Translate = (key: TextKey) => string;

/** Une question : une ligne ; la réponse s'ouvre dessous. */
function FaqRow(props: {
  readonly faq: Faq;
  readonly t: Translate;
  readonly onLexicon: () => void;
}) {
  const { faq, t } = props;
  const [open, setOpen] = useState(false);
  const answer = `help-faq-${faq.id}`;
  return (
    <li className="help-faq-row">
      <HelpFold
        {...{ open, answer }}
        name={t(`faq.${faq.id}.q` satisfies `faq.${FaqId}.q`)}
        testId={`faq-${faq.id}`}
        onToggle={() => {
          if (!open) noteGesture(faqGesture(faq));
          setOpen(!open);
        }}
      />
      {open && (
        <div id={answer} className="help-answer" data-testid={`faq-answer-${faq.id}`}>
          <p>{tutorialText(t(`faq.${faq.id}.a`), t)}</p>
          {faq.link === "lexicon" && (
            <button type="button" className="link-button" onClick={props.onLexicon}>
              {t("help.lexicon")}
              <GoMark />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Un chapitre : ouvert, ses tutos à faire ou à rejouer ; à venir, son numéro et sa date. */
function ChapterRow(props: {
  readonly entry: HelpChapter;
  readonly t: Translate;
  readonly onStart: (id: TutorialId) => void;
}) {
  const { entry, t } = props;
  const numeral = <span className="help-numeral">{chapterNumeral(entry.chapter)}</span>;
  if (!entry.open) {
    return (
      <li className="help-chapter is-closed" data-testid="help-chapter" data-open="false">
        <div className="help-chapter-head">
          {numeral}
          <span className="help-when">
            {entry.day === null
              ? t("help.opensPlaying")
              : fillText(t("help.opensOn"), { n: entry.day })}
          </span>
        </div>
      </li>
    );
  }
  return (
    <li className="help-chapter" data-testid="help-chapter" data-open="true">
      <div className="help-chapter-head">
        {numeral}
        <span className="help-chapter-name">{t(chapterNameKey(entry.chapter))}</span>
        {entry.left > 0 && (
          <span className="help-left">{fillText(t("help.left"), { n: entry.left })}</span>
        )}
      </div>
      <ul className="help-tutos">
        {entry.tutorials.map((tutorial) => (
          <HelpTutorialRow key={tutorial.id} {...{ tutorial, t }} onStart={props.onStart} />
        ))}
      </ul>
    </li>
  );
}

/**
 * La page « Aide » derrière la bouée (l'aide) : le « ? » des icônes de l'en-tête, les questions
 * fréquentes, puis les tutos par chapitre.
 */
export function HelpSheet(props: {
  readonly t: Translate;
  readonly lang: Lang;
  readonly tier: number;
  readonly state: PlayerState;
  readonly memory: TutorialMemory;
  readonly onStart: (id: TutorialId) => void;
  readonly onLexicon: () => void;
  readonly onClose: () => void;
}) {
  const { t } = props;
  return (
    <SheetFrame
      title={t("help.title")}
      testId="help-sheet"
      closeLabel={t("action.close")}
      onClose={props.onClose}
    >
      {/* Le « ? » de l'en-tête : le soleil du jour, puis les ressources, l'énergie et la puissance
        que l'en-tête montre à ce palier, comme App.tsx les ouvre (G-60, F-03) ; la puissance
        seulement quand l'écran est assez large pour la montrer (Counters.css). */}
      <ScreenLegend
        lang={props.lang}
        gesture="legendHeader"
        entries={() => [
          ...legendOf(props.lang, [
            line("day"),
            line("sugar"),
            ...(isVisible("bricksCounter", props.tier) ? [line("bricks")] : []),
            ...(isVisible("hunt", props.tier) ? [line("proteins")] : []),
            ...(isVisible("energy", props.tier) ? [line("energy")] : []),
            ...(isVisible("ranking", props.tier) && headerShowsPower() ? [line("power")] : []),
          ]),
          ...purseLegend(props.state, props.lang),
        ]}
        testId="header-legend"
      />
      <h3 className="help-heading">{t("help.faq")}</h3>
      <ul className="help-faq">
        {helpFaqs(props.tier).map((faq) => (
          <FaqRow key={faq.id} faq={faq} t={t} onLexicon={props.onLexicon} />
        ))}
      </ul>
      <h3 className="help-heading">{t("help.tutorials")}</h3>
      <ol className="help-chapters">
        {helpChapters(props.tier, props.memory).map((entry) => (
          <ChapterRow key={entry.chapter} entry={entry} t={t} onStart={props.onStart} />
        ))}
      </ol>
    </SheetFrame>
  );
}
