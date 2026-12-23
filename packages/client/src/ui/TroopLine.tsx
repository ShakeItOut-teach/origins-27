import type { ReactNode } from "react";
import type { FactIcon } from "../game/facts";
import { FactGlyph } from "./FactView";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly icon: FactIcon;
  readonly label: string;
  readonly testId: string;
  readonly fold?: { readonly open: boolean; readonly controls: string };
  readonly children?: ReactNode;
  readonly onClick: () => void;
}

export function TroopLine({ icon, label, testId, fold, children, onClick }: Props) {
  return (
    <button
      type="button"
      className="troop-line"
      aria-expanded={fold?.open}
      aria-controls={fold?.open === true ? fold.controls : undefined}
      data-testid={testId}
      onClick={onClick}
    >
      <FactGlyph icon={icon} />
      <span className="troop-line-label">{label}</span>
      {children}
      <LineIcon
        name={fold === undefined ? "next" : "unfold"}
        size={20}
        className="troop-line-mark"
      />
    </button>
  );
}
