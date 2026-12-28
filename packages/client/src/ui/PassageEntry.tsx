import type { PassageEntryKey } from "@o27/data";
import { pillButton, plainButton } from "../game/buttonKind";
import type { PassageDoor } from "../game/passageDoor";
import { passageEntryText } from "../game/passageEntryText";
import type { Lang } from "../game/text";
import { usePassageOpening } from "../game/usePassageOpening";
import { PassageTrouble } from "./PassageTrouble";
import "../theme/buttons.css";
import "./InstallEntry.css";

const ENTRIES = {
  browser: ["passage.entry.title", "passage.entry.text", "passage.entry.how"],
  app: ["passage.here.title", "passage.here.text", "passage.find"],
} as const satisfies Readonly<Record<PassageDoor["side"], readonly PassageEntryKey[]>>;

export function PassageEntry(props: {
  readonly lang: Lang;
  readonly door: PassageDoor;
  readonly onHow: () => void;
}) {
  const { lang, door, onHow } = props;
  const { opening, trouble, open } = usePassageOpening(door);
  const busy = opening !== null;
  const t = (key: PassageEntryKey): string => passageEntryText(lang, key);
  const [title, text, act] = ENTRIES[door.side];
  return (
    <div className="install-entry" data-testid="passage-entry">
      <strong>{t(title)}</strong>
      <span>{t(text)}</span>
      <div className="install-pair">
        <button
          type="button"
          {...pillButton("quiet", "small")}
          disabled={busy}
          data-testid="passage-act"
          onClick={() => {
            if (door.side === "app") open("find");
            else onHow();
          }}
        >
          {t(opening === "find" ? "passage.find.wait" : act)}
        </button>
        <button
          type="button"
          {...plainButton("link")}
          disabled={busy}
          data-testid="passage-type-open"
          onClick={() => {
            open("type");
          }}
        >
          {t(opening === "type" ? "passage.entry.type.wait" : "passage.entry.type")}
        </button>
      </div>
      <PassageTrouble lang={lang} view={trouble} />
    </div>
  );
}
