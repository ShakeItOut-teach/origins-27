import { useEffect } from "react";
import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { GuideWelcomeSheet } from "./GuideWelcomeSheet";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./GuideWelcomeSheet").then((module) => module.GuideWelcomeSheet),
);

function Missed({ onMissed }: { readonly onMissed: () => void }) {
  useEffect(onMissed, [onMissed]);
  return null;
}

export function GuideWelcome(props: ComponentProps<typeof GuideWelcomeSheet>) {
  return (
    <OnDemand
      part={sheet}
      props={props}
      still={(gap) =>
        gap.kind === "waiting" ? (
          <span hidden data-sheet-wait="" />
        ) : (
          <Missed
            onMissed={() => {
              props.answer("closed");
            }}
          />
        )
      }
    />
  );
}
