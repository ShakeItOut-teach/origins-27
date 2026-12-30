import { useState } from "react";
import { trailAfter } from "./backTrail";
import { noteMove } from "./noteMove";
import { comeBackToPage, PAGE_TAB } from "./placeScroll";
import { refocus } from "./refocus";
import { moveTo, onSlide, settlePlace } from "./tabs";
import type { Place, Rubric, Tab, TabsContext } from "./tabs";
import { SYMBIOSOME } from "./tutorialMarks";
import { useBackKey } from "./useBackKey";

const SLIDE: Place = { tab: "cell", rubric: "slide" };
const OPEN_PAGE = `${PAGE_TAB}[aria-selected="true"]`;

const isSame = (one: Place, other: Place): boolean =>
  one.tab === other.tab && one.rubric === other.rubric;

export function pagesAfter(trail: readonly Place[], from: Place, to: Place): readonly Place[] {
  if (onSlide(from) || onSlide(to) || from.tab !== to.tab) return [];
  return trailAfter(trail, from, to, isSame);
}

export function usePlace(
  context: TabsContext,
): readonly [Place, (tab: Tab, rubric: Rubric | null) => void] {
  const [place, setPlace] = useState<Place>(SLIDE);
  const [trail, setTrail] = useState<readonly Place[]>([]);
  const here = settlePlace(place, context);
  const go = (tab: Tab, rubric: Rubric | null): void => {
    const move = moveTo(here, { tab, rubric }, context);
    noteMove(move);
    setTrail((pages) => pagesAfter(pages, here, move.place));
    setPlace(move.place);
  };
  const { tab, rubric } = trail.at(-1) ?? SLIDE;
  useBackKey(
    () => {
      comeBackToPage();
      go(tab, rubric);
      refocus(onSlide({ tab, rubric }) ? SYMBIOSOME : OPEN_PAGE, { preventScroll: true });
    },
    onSlide(here) ? 0 : trail.length + 1,
    { isPage: true },
  );
  return [here, go];
}
