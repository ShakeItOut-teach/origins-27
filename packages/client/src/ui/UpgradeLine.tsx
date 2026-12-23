import { plannedLevel } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { turnFold } from "../game/centrosomeView";
import { line } from "../game/facts";
import { sheetShownFor } from "../game/sheetLegend";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useReveal } from "../game/useReveal";
import { LineIcon } from "./LineIcon";
import { TroopLine } from "./TroopLine";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpen: (id: OrganelleId) => void;
  readonly children: ReactNode;
}

export function UpgradeLine({ state, lang, onOpen, children }: Props) {
  const [open, setOpen] = useState(false);
  const shown = useReveal(open);
  const capped = sheetShownFor(state, "nursery").capped;
  const label = translate(lang, "centro.upgrade");
  const n = plannedLevel(state, "nursery") + 1;
  if (capped)
    return (
      <TroopLine
        icon={line("levelUp")}
        label={label}
        testId="upgrade-nucleus"
        onClick={() => {
          onOpen("nucleus");
        }}
      >
        <span
          className="troop-line-lock"
          role="img"
          aria-label={fillText(translate(lang, "nucleus.needed"), { n })}
        >
          <LineIcon name="lock" size={20} />
          {translate(lang, "organelle.nucleus.name")}
          <strong>{n}</strong>
        </span>
      </TroopLine>
    );
  return (
    <div ref={shown}>
      <TroopLine
        icon={line("levelUp")}
        label={label}
        fold={{ open, controls: "centro-upgrade" }}
        testId="upgrade-fold"
        onClick={() => {
          turnFold(open, "upgradeShown", setOpen);
        }}
      />
      {open && (
        <div className="troop-line-open" id="centro-upgrade">
          {children}
        </div>
      )}
    </div>
  );
}
