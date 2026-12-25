import { useRef, useState } from "react";
import type { CSSProperties, SubmitEvent, RefObject } from "react";
import type { SliderSource } from "../ui/TroopSlider";
import type { Asked } from "./centrosomeView";
import { isTooSoon } from "./doubleSend";
import { useKeyboardRoom } from "./useKeyboardRoom";

export interface TrayWays {
  readonly asked: Asked;
  readonly count: number;
  readonly refused: boolean;
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly onAsked: (asked: Asked) => void;
  readonly onLaunch: (asked: Asked) => void;
}

export function useTray({ asked, count, refused, fieldRef, onAsked, onLaunch }: TrayWays) {
  const formRef = useRef<HTMLFormElement>(null);
  const lastSent = useRef<number | null>(null);
  const unslid = useRef<Asked | null>(null);
  const keyboard = useKeyboardRoom();
  const [quiet, setQuiet] = useState(false);
  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (refused || isTooSoon(lastSent.current, event.timeStamp)) return;
    lastSent.current = event.timeStamp;
    onLaunch({ count, by: asked.by });
    setQuiet(keyboard > 0);
    if (document.activeElement === fieldRef.current)
      formRef.current?.focus({ preventScroll: true });
  };
  const onHold = (): void => {
    unslid.current = asked;
  };
  const onValue = (value: number, by: SliderSource): void => {
    if (by !== "undone") onAsked({ count: value, by });
    else onAsked(asked.by === "slid" ? (unslid.current ?? asked) : asked);
  };
  const form = {
    className: `troop-tray${keyboard > 0 ? " is-lifted" : ""}`,
    style: { "--keyboard": `${String(keyboard)}px` } as CSSProperties,
    tabIndex: -1,
    "data-quiet": quiet ? "" : undefined,
    "data-testid": "troop-tray",
    onSubmit,
  };
  return { formRef, form, slider: { onHold, onValue } };
}
