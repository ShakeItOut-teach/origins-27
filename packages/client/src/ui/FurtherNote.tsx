import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { levelView } from "../game/levelButton";
import { useLevelPaths } from "../game/levelWays";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";

export function FurtherNote(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
}) {
  const { state, id, lang } = props;
  const { further } = useLevelPaths();
  const { step } = levelView(state, id);
  if (step?.kind !== "offer" || !step.further) return null;
  return (
    <p className="storage-hint sheet-higher" data-testid="sheet-higher">
      <span>{translate(lang, "sheet.higher")}</span>
      <button
        type="button"
        className="link-button"
        data-testid="sheet-go-further"
        onClick={further}
      >
        {translate(lang, "sheet.goFurther")}
        <GoMark />
      </button>
    </p>
  );
}
