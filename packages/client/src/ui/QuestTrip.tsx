import type { PlayerState } from "@o27/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useCalmMoment } from "../game/calmMoment";
import { dueQuests, questTrip } from "../game/questTrip";
import type { QuestTrip as Trip } from "../game/questTrip";
import type { GameStore } from "../game/store";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { ArrivalView } from "../game/useArrival";
import type { ReturnNews } from "../game/useReturnNews";
import type { TutorialView } from "../game/useTutorial";
import { Voice } from "./Voice";

export function QuestTrip(props: {
  readonly store: Pick<GameStore, "subscribe" | "awaitsNews">;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly here: Place;
  readonly news: Pick<ReturnNews, "pending" | "shown">;
  readonly arrival: Pick<ArrivalView, "covered">;
  readonly tutorial: { readonly session: Pick<TutorialView["session"], "running" | "know"> };
  readonly announcing: boolean;
  readonly onGo: (tab: "cell", rubric: "chests") => void;
  readonly trip?: Trip;
}) {
  const { store, state, here, news, tutorial, onGo, trip = questTrip() } = props;
  const [isLed, setLed] = useState(false);
  const memory = useSyncExternalStore(trip.subscribe, trip.get, trip.get);
  const asking = useSyncExternalStore(store.subscribe, store.awaitsNews, store.awaitsNews);
  const waiting = dueQuests(state, memory).length > 0;
  const onPage = here.rubric === "chests";
  const { running, know } = tutorial.session;
  useCalmMoment(
    waiting && !onPage,
    {
      guided: running !== null || know !== null,
      arriving: props.arrival.covered,
      news: asking || news.pending || news.shown || props.announcing,
    },
    () => {
      onGo("cell", "chests");
      trip.lead(state);
      setLed(true);
    },
  );
  useEffect(() => {
    if (waiting && onPage) trip.seen(state);
  }, [waiting, onPage, trip, state]);
  useEffect(() => {
    if (!onPage) return undefined;
    return () => {
      trip.leave();
      setLed(false);
    };
  }, [onPage, trip]);
  if (!isLed || !onPage) return null;
  return <Voice>{translate(props.lang, "questTrip.led")}</Voice>;
}
