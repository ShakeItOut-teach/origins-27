import { pillButton } from "../game/buttonKind";
import { passageEntryText } from "../game/passageEntryText";
import { passageText } from "../game/passageText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PassageSteps } from "./PassageSteps";
import type { PassageStep } from "./PassageSteps";
import { SheetFrame } from "./SheetFrame";

const SAFARI = [
  { text: "passage.install.safari.share", icon: "sendLink" },
  { text: "passage.install.safari.add" },
  { text: "passage.install.safari.done" },
  { text: "passage.install.open" },
] as const satisfies readonly PassageStep[];

const STEPS = {
  safari: SAFARI,
  other: [{ text: "passage.install.other" }, ...SAFARI],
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
  const words = { lang, side: "browser" } as const;
  return (
    <SheetFrame
      title={passageText(words, "passage.install.title")}
      testId={`passage-install-${browser}`}
      closeLabel={translate(lang, "action.close")}
      onClose={onClose}
    >
      <PassageSteps words={words} steps={STEPS[browser]} />
      <div className="passage-acts">
        <button
          type="button"
          {...pillButton("main")}
          data-testid="passage-install-type"
          onClick={onType}
        >
          {passageEntryText(lang, "passage.entry.type")}
        </button>
      </div>
    </SheetFrame>
  );
}
