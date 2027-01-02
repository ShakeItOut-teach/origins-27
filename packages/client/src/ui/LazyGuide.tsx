import { useEffect } from "react";
import { guideDesk } from "../game/guideDesk";
import { createPart } from "../game/lazyPart";
import { soundSettings } from "../game/soundSettings";
import type { GuideProps } from "./Guide";
import { OnDemand } from "./OnDemand";

const guide = createPart(() => import("./Guide").then((module) => module.Guide));

function GuideGone() {
  useEffect(() => {
    guideDesk().stop();
  }, []);
  return null;
}

export function LazyGuide(given: Omit<GuideProps, "sound">) {
  const props = { ...given, sound: soundSettings() };
  return (
    <OnDemand
      part={guide}
      props={props}
      still={(gap) => (gap.kind === "waiting" ? null : <GuideGone />)}
    />
  );
}
