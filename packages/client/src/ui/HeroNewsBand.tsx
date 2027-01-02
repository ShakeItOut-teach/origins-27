import type { PlayerState } from "@o27/core";
import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { useCalmMoment } from "../game/screenBusy";
import { noteGesture } from "../game/gestures";
import { guideDesk } from "../game/guideDesk";
import type { GuideDesk } from "../game/guideDesk";
import { newsLines, newsText, readTold, runNewsLine, tellNews } from "../game/heroNews";
import type { NewsLine } from "../game/heroNews";
import { deviceShelf } from "../game/shelf";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import type { ArrivalView } from "../game/useArrival";
import type { ReturnNews } from "../game/useReturnNews";
import type { TutorialView } from "../game/useTutorial";
import { HeroMedal } from "./HeroPlate";
import { Voice } from "./Voice";
import "./HeroNewsBand.css";

export function HeroNewsBand(props: {
  readonly store: Pick<GameStore, "subscribe" | "awaitsNews">;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly news: Pick<ReturnNews, "pending" | "shown">;
  readonly arrival: Pick<ArrivalView, "busy">;
  readonly tutorial: { readonly session: Pick<TutorialView["session"], "running" | "know"> };
  readonly announcing: boolean;
  readonly desk?: Pick<GuideDesk, "subscribe" | "get">;
}) {
  const { store, state, lang, news, desk = guideDesk() } = props;
  const { running, know } = props.tutorial.session;
  const asking = useSyncExternalStore(store.subscribe, store.awaitsNews, store.awaitsNews);
  const guide = useSyncExternalStore(desk.subscribe, desk.get, desk.get);
  const [told, setTold] = useState(() => readTold(deviceShelf()));
  const [lines, setLines] = useState<readonly NewsLine[]>([]);
  const [said, setSaid] = useState("");
  const due = newsLines(state, told);
  const line = lines[0];
  const occupied = {
    guided: guide.on || running !== null || know !== null,
    arriving: props.arrival.busy,
    news: asking || news.pending || news.shown || props.announcing,
  };
  useCalmMoment(line === undefined && due.length > 0, occupied, () => {
    setLines(due);
  });
  const isHeld = useEffectEvent(
    () => occupied.guided || occupied.arriving || news.pending || news.shown || props.announcing,
  );
  const text = line === undefined ? "" : newsText(lang, line);
  useEffect(() => {
    if (line === undefined) return undefined;
    setSaid(text);
    return runNewsLine(
      () => isHeld(),
      () => {
        noteGesture("heroNewsSeen");
        setTold((before) => tellNews(deviceShelf(), before, line));
        setLines((before) => before.slice(1));
      },
      () => {
        setLines([]);
      },
    );
  }, [line, text]);
  return (
    <>
      {line !== undefined && (
        <div className="hero-news" aria-hidden="true" data-testid="hero-news">
          <p key={text} className="hero-news-line">
            {line.kind === "one" && (
              <HeroMedal
                hero={line.news.hero}
                unknown={state.heroes.owned[line.news.hero] === undefined}
              />
            )}
            {text}
          </p>
        </div>
      )}
      <Voice>{said}</Voice>
    </>
  );
}
