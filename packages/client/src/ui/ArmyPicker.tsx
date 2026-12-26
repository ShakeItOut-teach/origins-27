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

function roleKey(role: ArmyRole, defends: boolean): PageTextKey {
  return role === "defend" && !defends ? "centro.role.shell" : ROLE_KEYS[role];
}

const figureOf = (line: ArmyLine): TroopId => line.figure ?? line.lead;

interface Props {
  readonly lang: Lang;
  readonly lines: readonly ArmyLine[];
  readonly picked: TroopId;
  readonly living: ReadonlyMap<TroopId, Alive>;
  readonly defends: boolean;
  readonly hideLone?: boolean;
  readonly owned?: PageTextKey;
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

export function ArmyPicker(props: Props) {
  const { lang, lines, picked, living, defends, onPick } = props;
  const said = props.owned ?? "centro.voice.owned";
  const ranks = ranksOf(lines);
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
            data-testid={`troop-role-${line.role}`}
            onMouseDown={keepKeyboard}
            onClick={() => {
              onPick(line.lead);
            }}
          >
            <span className="army-role-head">
              <TroopIcon
                id={figureOf(line)}
                size={32}
                alive={
                  figureOf(line) === picked ? "still" : (living.get(figureOf(line)) ?? "still")
                }
              />
              {line.open ? (
                <TroopCount {...{ lang, said }} owned={line.owned} growing={0} />
              ) : (
                <ClosedCount lang={lang} rank={line.levels[0]?.rank ?? 1} />
              )}
            </span>
            <span className="army-role-name">
              {centrosomeText(lang, roleKey(line.role, defends))}
            </span>
          </button>
        ))}
      </div>
      {(ranks.length > 1 || props.hideLone !== true) && (
        <div
          className="army-levels"
          style={{ gridTemplateColumns: `repeat(${String(ranks.length)}, minmax(0, 1fr))` }}
          data-testid="army-levels"
        >
          {levels.map((level) => (
            <LevelPick
              key={level.troop}
              {...{ lang, level, said }}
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
