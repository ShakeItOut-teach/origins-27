import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { gainLines } from "../game/gainLines";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LineIcon } from "./LineIcon";
import "./GainList.css";

export function GainList(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
}) {
  const { state, id, lang } = props;
  const lines = gainLines(state, id, lang);
  if (lines.length === 0) return null;
  return (
    <ul className="gains" data-testid="gains">
      {lines.map((line) => (
        <li key={line.id} data-gain={line.id}>
          {line.icon !== null && (
            <span className="gain-icon">
              <LineIcon name={line.icon} size={20} />
            </span>
          )}
          <span className="gain-text">{line.text}</span>
          <FactView fact={line.value} className="gain-value" />
        </li>
      ))}
      {lines.some((line) => line.grows) && (
        <li className="gains-next" data-testid="gains-next">
          <span className="gain-icon">
            <LineIcon name="then" size={20} />
          </span>
          <span className="gain-text">{translate(lang, "gain.next")}</span>
        </li>
      )}
    </ul>
  );
}
