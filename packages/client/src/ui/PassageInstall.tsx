import { pillButton } from "../game/buttonKind";
import { passageText } from "../game/passageText";
import type { Lang } from "../game/text";
import { PassageFrame } from "./PassageFrame";
import { PassageSteps } from "./PassageSteps";
import type { PassageStep } from "./PassageSteps";

const STEPS = {
  safari: [
    { text: "passage.install.safari.share", icon: "sendLink" },
    { text: "passage.install.safari.add" },
    { text: "passage.install.safari.done" },
    { text: "passage.install.open" },
  ],
  chrome: [
    { text: "passage.install.chrome.share", icon: "sendLink" },
    { text: "passage.install.chrome.add" },
    { text: "passage.install.chrome.done" },
    { text: "passage.install.open" },
  ],
} as const satisfies Readonly<Record<string, readonly PassageStep[]>>;

export function PassageInstall(props: {
  readonly lang: Lang;
  readonly browser: keyof typeof STEPS;
  readonly onClose: () => void;
  readonly onType: () => void;
}) {
  const { lang, browser, onClose, onType } = props;
  return (
    <PassageFrame
      {...{ lang, onClose }}
      title={passageText(lang, "passage.install.title")}
      testId={`passage-install-${browser}`}
    >
      <PassageSteps lang={lang} steps={STEPS[browser]} />
      <div className="passage-acts">
        <button type="button" {...pillButton("main")} onClick={onType}>
          {passageText(lang, "passage.entry.type")}
        </button>
      </div>
    </PassageFrame>
  );
}
