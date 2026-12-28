import { pillButton } from "../game/buttonKind";
import type { PassageDoor } from "../game/passageDoor";
import { passageEntryText } from "../game/passageEntryText";
import type { Lang } from "../game/text";
import { usePassageOpening } from "../game/usePassageOpening";
import { PassageTrouble } from "./PassageTrouble";
import { PassageSteps } from "./PassageSteps";
import type { PassageStep } from "./PassageSteps";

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

export function PassageInstall(props: { readonly lang: Lang; readonly door: PassageDoor }) {
  const { lang, door } = props;
  const { opening, trouble, open } = usePassageOpening(door);
  const busy = opening !== null;
  const words = { lang, side: "browser" } as const;
  return (
    <div className="passage-body" data-testid={`passage-install-${door.browser}`}>
      <PassageSteps words={words} steps={STEPS[door.browser]} />
      <div className="passage-acts">
        <button
          type="button"
          {...pillButton("main")}
          disabled={busy}
          data-testid="passage-install-type"
          onClick={() => {
            open("type");
          }}
        >
          {passageEntryText(lang, busy ? "passage.entry.type.wait" : "passage.entry.type")}
        </button>
        <PassageTrouble lang={lang} view={trouble} />
      </div>
    </div>
  );
}
