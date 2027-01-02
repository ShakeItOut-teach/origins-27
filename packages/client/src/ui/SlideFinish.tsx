import { boostsReady } from "@o27/core";
import type { BoostChoice, PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import type { CSSProperties } from "react";
import { pillButton } from "../game/buttonKind";
import { useSlideFinish } from "../game/slideFinish";
import type { Point } from "../game/slideLayout";
import type { Place } from "../game/slidePlace";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Marked } from "../game/useSlidePlaces";
import { LineIcon } from "./LineIcon";
import "./SlideFinish.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly choice: BoostChoice | null;
  readonly work: Marked | null;
  readonly place: Place;
  readonly seat: Point | null;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpen: (id: OrganelleId) => void;
}

export function SlideFinish({ state, lang, choice, work, place, seat, onOrder, onOpen }: Props) {
  const running = state.construction;
  const isShown = choice !== null && work !== null && seat !== null && running !== null;
  const shown = isShown ? `${running.organelle}/${String(running.toLevel)}` : null;
  const tap = useSlideFinish(shown, onOrder, () => {
    if (running !== null) onOpen(running.organelle);
  });
  if (choice === null || work === null || seat === null) return null;
  const what = translate(lang, "action.finishConstruction");
  const { className, ...kind } = pillButton("main", "small");
  return (
    <button
      type="button"
      className={`${className} slide-finish`}
      {...kind}
      style={
        {
          "--x": place.x,
          "--y": place.y,
          "--mark-x": `${seat.x.toFixed(1)}px`,
          "--mark-y": `${seat.y.toFixed(1)}px`,
        } as CSSProperties
      }
      aria-label={fillText(translate(lang, "boost.voice"), { what, n: boostsReady(state) })}
      data-testid="slide-finish"
      onClick={({ timeStamp }) => {
        tap(choice, timeStamp);
      }}
    >
      <LineIcon name="boost" size={20} />
      {translate(lang, "action.finish")}
      <span className="slide-finish-left">{work.left}</span>
    </button>
  );
}
