import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { GuideAgain as GuideAgainNow } from "./GuideAgain";
import type { GuideWelcomeSheet } from "./GuideWelcomeSheet";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./GuideWelcomeSheet").then((module) => module.GuideWelcomeSheet),
);

const again = createPart(() => import("./GuideAgain").then((module) => module.GuideAgain));

export function GuideAgain(props: ComponentProps<typeof GuideAgainNow>) {
  return <OnDemand part={again} props={props} still={() => null} />;
}

export function GuideWelcome(props: ComponentProps<typeof GuideWelcomeSheet>) {
  return <OnDemand part={sheet} props={props} sheet isHeld={false} onDismiss={props.answer} />;
}
