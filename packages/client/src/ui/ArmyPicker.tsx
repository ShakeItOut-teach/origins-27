import type { TroopId } from "@o27/data";
import { ranksOf, roleOf } from "../game/army";
import type { ArmyLine, ArmyRole } from "../game/army";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import type { Alive } from "../game/livingTroops";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { LevelPick } from "./LevelPick";
import { LineIcon } from "./LineIcon";
import { TroopCount } from "./TroopCount";
import "./ArmyPicker.css";

const ROLE_KEYS: Readonly<Record<ArmyRole, PageTextKey>> = {
  frappe: "stat.attack",
  defend: "stat.defense",
  file: "centro.role.file",
  porte: "centro.role.porte",
  branche: "centro.role.branche",
};

interface Props {
  readonly lang: Lang;
  readonly lines: readonly ArmyLine[];
  readonly picked: TroopId;
  readonly living: ReadonlyMap<TroopId, Alive>;
  readonly onPick: (troop: TroopId) => void;
}

function ClosedCount({ lang, rank }: { readonly lang: Lang; readonly rank: number }) {
  return (
    <span
      className="army-closed"
      role="img"
      aria-label={fillText(centrosomeText(lang, "centro.closed.voice"), { n: rank })}
    >
      <LineIcon name="lock" size={20} />
    </span>
  );
}

export function ArmyPicker({ lang, lines, picked, living, onPick }: Props) {
  const ranks = ranksOf(lines);
  const layered = ranks.length > 1;
  const role = roleOf(picked);
  const levels = lines.find((line) => line.role === role)?.levels ?? [];
  return (
    <>
      <div
        className="army-roles"
        data-many={lines.length > 4 ? "" : undefined}
        data-testid="army-roles"
      >
        {lines.map((line) => (
          <button
            key={line.role}
            type="button"
            className={`army-role${line.open ? "" : " is-closed"}`}
            aria-pressed={line.role === role}
            aria-disabled={line.open ? undefined : "true"}
            data-testid={layered ? `troop-role-${line.role}` : `troop-pick-${line.lead}`}
            onMouseDown={keepKeyboard}
            onClick={() => {
              onPick(line.lead);
            }}
          >
            <span className="army-role-head">
              <TroopIcon
                id={line.lead}
                size={32}
                alive={line.lead === picked ? "still" : (living.get(line.lead) ?? "still")}
              />
              {line.open ? (
                <TroopCount lang={lang} owned={line.owned} growing={layered ? 0 : line.growing} />
              ) : (
                <ClosedCount lang={lang} rank={line.levels[0]?.rank ?? 1} />
              )}
            </span>
            <span className="army-role-name">
              {centrosomeText(lang, layered ? ROLE_KEYS[line.role] : `troop.${line.lead}.name`)}
            </span>
          </button>
        ))}
      </div>
      {layered && (
        <div
          className="army-levels"
          style={{ gridTemplateColumns: `repeat(${String(ranks.length)}, minmax(0, 1fr))` }}
          data-testid="army-levels"
        >
          {levels.map((level) => (
            <LevelPick
              key={level.troop}
              {...{ lang, level }}
              column={ranks.indexOf(level.rank) + 1}
              picked={level.troop === picked}
              onPick={() => {
                onPick(level.troop);
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
