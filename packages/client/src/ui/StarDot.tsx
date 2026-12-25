import type { ComponentProps } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { WaitBadge } from "./WaitBadge";

const READY = { count: 1, tone: "reward" } as const;

export function StarDot(props: {
  readonly shown: boolean;
  readonly lang: Lang;
  readonly on: ComponentProps<typeof WaitBadge>["on"];
}) {
  if (!props.shown) return null;
  return (
    <>
      <WaitBadge waiting={READY} on={props.on} testId="star-dot" />
      <span className="voice-only">{translate(props.lang, "purse.ready")}</span>
    </>
  );
}
