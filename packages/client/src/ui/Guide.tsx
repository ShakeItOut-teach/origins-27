import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import { useRef, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode } from "react";
import { guideDesk } from "../game/guideDesk";
import { placeSays } from "../game/guideGoal";
import { useRefusal } from "../game/guideRefusal";
import { GUIDE_CHAPTERS } from "../game/guideSteps";
import { guideText } from "../game/guideText";
import type { SoundSettingsStore } from "../game/soundSettings";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGuide } from "../game/useGuide";
import type { GuideShown } from "../game/useGuide";
import { useSettled } from "../game/useSettled";
import { Dialog } from "./Dialog";
import { GlyphButton } from "./GlyphButton";
import { fitLine } from "../game/guideFit";
import { GuideLine } from "./GuideLine";
import { GuideSaid } from "./GuideSaid";
import { GuideWait } from "./GuideWait";
import { LineIcon } from "./LineIcon";
import { NoteHead } from "./NoteHead";
import "./TutorialGuideShape.css";
import "./Guide.css";

export interface GuideProps {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly paused: boolean;
  readonly sound: SoundSettingsStore;
  readonly learned: (chapter: TutorialId) => void;
  readonly left: (chapter: TutorialId) => void;
  readonly onWords: (real: boolean) => void;
}

const WINDOW = "end";

function GuideSound({ lang, sound }: Pick<GuideProps, "lang" | "sound">) {
  const settings = useSyncExternalStore(sound.subscribe, sound.get);
  return (
    <GlyphButton
      name={translate(lang, "sound.toggle")}
      className="guide-sound"
      testId="guide-sound"
      pressed={settings.on}
      onClick={() => {
        sound.set({ ...settings, on: !settings.on });
      }}
    >
      <LineIcon name={settings.on ? "sound" : "mute"} />
    </GlyphButton>
  );
}

function GuideEnd(props: {
  readonly lang: Lang;
  readonly text: string;
  readonly place: string | null;
  readonly onEnd: () => void;
  readonly children: ReactNode;
}) {
  const { lang, text, place } = props;
  const ready = useSettled("guide-end");
  const go = useRef<HTMLButtonElement>(null);
  const close = {
    label: translate(lang, "action.close"),
    onClose: () => {
      if (ready()) props.onEnd();
    },
  };
  return (
    <Dialog veilClassName="veil" className="note" initialFocus={go} close={close}>
      {(titleId) => (
        <>
          <NoteHead closeLabel={close.label} onClose={close.onClose}>
            <p id={titleId} data-testid="guide-text">
              <GuideLine text={text} />
            </p>
          </NoteHead>
          {place !== null && (
            <p className="guide-place" data-testid="guide-place">
              <GuideLine text={place} />
            </p>
          )}
          <button
            ref={go}
            type="button"
            className="button"
            data-testid="guide-ok"
            data-guide-go=""
            onClick={close.onClose}
          >
            {guideText(lang, "guide.endOk")}
          </button>
          {props.children}
        </>
      )}
    </Dialog>
  );
}

function GuideActs(props: {
  readonly lang: Lang;
  readonly shown: GuideShown;
  readonly onSeen: () => void;
  readonly onWords: (real: boolean) => void;
  readonly children: ReactNode;
}) {
  const { lang, shown, onSeen, onWords } = props;
  const { ok, words = false } = shown.aim;
  const style = { "--guide-lift": `${String(shown.lift)}px` } as CSSProperties;
  return (
    <div className="guide-acts" style={style}>
      {words && (
        <div className="guide-words" data-guide-go="">
          {[false, true].map((real) => (
            <button
              key={String(real)}
              type="button"
              className="button button-quiet guide-word"
              data-testid={real ? "guide-words-real" : "guide-words-simple"}
              onClick={() => {
                onWords(real);
                onSeen();
              }}
            >
              {guideText(lang, real ? "guide.namesReal" : "guide.namesSimple")}
              <small>
                <GuideLine
                  text={`[${translate(lang, "organelle.mitochondrion.name", real)}|mitochondrion]`}
                />
              </small>
            </button>
          ))}
        </div>
      )}
      {ok !== undefined && (
        <button
          type="button"
          className="button"
          data-testid="guide-ok"
          data-guide-go=""
          onClick={onSeen}
        >
          {guideText(lang, ok)}
        </button>
      )}
      {props.children}
    </div>
  );
}

function GuideThread({ at }: { readonly at: number }) {
  return (
    <span className="guide-thread" aria-hidden="true" data-testid="guide-thread">
      {GUIDE_CHAPTERS.map((chapter, index) => (
        <i key={chapter} className={index < at ? "is-reached" : undefined} />
      ))}
    </span>
  );
}

export function Guide({ lang, sound, onWords, left, ...input }: GuideProps) {
  const desk = guideDesk();
  const [refusal, stray] = useRefusal();
  const [shown, onRead] = useGuide({ ...input, desk, stray });
  if (shown === null) return null;
  const { aim, step, open, chapter } = shown;
  const see = (): void => {
    desk.see(step);
  };
  const text = guideText(lang, aim.say, aim.fill);
  const mark = { "data-guide": "", "data-testid": "guide", "data-step": step };
  const leave = open && (
    <button
      type="button"
      className="button button-quiet guide-leave"
      data-testid="guide-leave"
      onClick={() => {
        left(chapter);
        desk.stop();
      }}
    >
      {guideText(lang, "guide.leave")}
    </button>
  );
  if (step === WINDOW && aim.ok !== undefined) {
    const said = placeSays(input.state, lang);
    const place = said === null ? null : guideText(lang, said.say, said.fill);
    return (
      <div {...mark}>
        <GuideEnd {...{ lang, text, place }} onEnd={see}>
          {leave}
        </GuideEnd>
      </div>
    );
  }
  const at = GUIDE_CHAPTERS.indexOf(chapter) + 1;
  const stage = guideText(lang, "guide.stage", { n: at, total: GUIDE_CHAPTERS.length });
  return (
    <aside
      className={`guide is-band${aim.waits === undefined ? "" : " is-wait"}`}
      aria-label={`${guideText(lang, "guide.name")}, ${stage}`}
      {...mark}
    >
      <span className="guide-figure" aria-hidden="true" />
      <GuideSaid {...{ lang, refusal }}>
        {aim.waits === undefined ? (
          <p role="status" data-testid="guide-text" ref={fitLine()}>
            <GuideLine text={text} />
          </p>
        ) : (
          <GuideWait
            key={step}
            {...{ lang, desk, onRead, state: input.state, kind: aim.waits, line: text }}
          />
        )}
      </GuideSaid>
      <GuideThread at={at} />
      <GuideActs {...{ lang, shown, onWords }} onSeen={see}>
        {leave}
      </GuideActs>
      <GuideSound {...{ lang, sound }} />
    </aside>
  );
}
