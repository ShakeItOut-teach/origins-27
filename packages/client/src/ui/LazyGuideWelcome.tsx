import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { GuideWelcomeSheet } from "./GuideWelcomeSheet";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./GuideWelcomeSheet").then((module) => module.GuideWelcomeSheet),
);

export function GuideWelcome(props: ComponentProps<typeof GuideWelcomeSheet>) {
  return <OnDemand part={sheet} props={props} sheet isHeld={false} onDismiss={props.answer} />;
}
