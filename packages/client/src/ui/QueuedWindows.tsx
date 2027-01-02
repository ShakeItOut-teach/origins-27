import type { PlayerState } from "@o27/core";
import type { ComponentProps } from "react";
import { guideDesk } from "../game/guideDesk";
import type { GameStore } from "../game/store";
import type { ArrivalView } from "../game/useArrival";
import type { Lang } from "../game/text";
import type { ReturnNews } from "../game/useReturnNews";
import type { TutorialView } from "../game/useTutorial";
import { GenesOpen } from "./GenesOpen";
import { HeroFormed } from "./HeroFormed";
import { HeroNews } from "./HeroNews";
import { FriendLink } from "./LazyFriendLink";
import { GuideAgain, GuideWelcome } from "./LazyGuideWelcome";

export function QueuedWindows(props: {
  readonly news: Pick<ReturnNews, "pending" | "shown">;
  readonly announcing: boolean;
  readonly state: PlayerState;
  readonly store: GameStore;
  readonly lang: Lang;
  readonly arrival: Pick<ArrivalView, "covered" | "busy" | "welcome">;
  readonly tutorial: Pick<TutorialView, "refuseAll"> & ComponentProps<typeof HeroNews>["tutorial"];
  readonly onGo: ComponentProps<typeof GenesOpen>["onGo"];
}) {
  const { news, announcing, state, store, lang, arrival, tutorial, onGo } = props;
  const { welcome } = arrival;
  const isHeld = news.pending || announcing || arrival.busy;
  const refuse = (): void => {
    guideDesk().stop();
    tutorial.refuseAll();
  };
  return (
    <>
      {announcing && <GenesOpen {...{ lang, onGo }} season={state.seasonStart} />}
      {welcome.due && !arrival.covered && (
        <GuideWelcome {...{ lang }} answer={welcome.answer} refuse={refuse} />
      )}
      {welcome.refused && (
        <GuideAgain
          {...{ lang, state }}
          paused={isHeld}
          answer={(yes) => {
            if (yes) tutorial.refuseAll(false);
            welcome.again(yes);
          }}
        />
      )}
      <FriendLink {...{ lang, store, isHeld }} />
      <HeroFormed {...{ lang, store, state, isHeld }} />
      <HeroNews {...{ news, announcing, state, store, lang, arrival, tutorial }} />
    </>
  );
}
