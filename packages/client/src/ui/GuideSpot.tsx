import { saveScience } from "../game/text";
import type { TutorialView } from "../game/useTutorial";
import type { GuideProps } from "./Guide";
import { LazyGuide } from "./LazyGuide";

interface Props extends Pick<GuideProps, "lang" | "state" | "clock"> {
  readonly isOn: boolean;
  readonly pauses: readonly boolean[];
  readonly tutorial: Pick<TutorialView, "learned" | "left">;
  readonly onScience: (real: boolean) => void;
}

export function GuideSpot({ isOn, pauses, tutorial, onScience, ...rest }: Props) {
  if (!isOn) return null;
  return (
    <LazyGuide
      {...rest}
      paused={pauses.includes(true)}
      learned={tutorial.learned}
      left={tutorial.left}
      onWords={(real) => {
        saveScience(window.localStorage, real);
        onScience(real);
      }}
    />
  );
}
