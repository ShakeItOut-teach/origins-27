import { useId, useState } from "react";
import { PANEL_TITLE } from "../game/accountPanels";
import type { AccountPanel } from "../game/accountPanels";
import { translate } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { SettingsTab } from "./SettingsTab";
import type { SettingsProps } from "./SettingsTab";

interface Props extends SettingsProps {
  readonly onClose: () => void;
}

export function AccountSheet({ onClose, ...settings }: Props) {
  const titleId = useId();
  const [panel, setPanel] = useState<AccountPanel>("home");
  const close = { label: translate(settings.lang, "action.close"), onClose };
  return (
    <Dialog
      veilClassName="veil veil-bottom"
      className="sheet sheet-tall"
      testId="account"
      titleId={titleId}
      close={close}
    >
      <div className="sheet-head sheet-head-plain">
        <div>
          <h2 id={titleId}>{translate(settings.lang, PANEL_TITLE[panel])}</h2>
        </div>
        <GlyphClose {...close} />
      </div>
      <SettingsTab {...settings} panel={panel} onPanel={setPanel} />
    </Dialog>
  );
}
