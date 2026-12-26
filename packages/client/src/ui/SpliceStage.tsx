import { lockedIn } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { rankOf } from "../game/army";
import { troopSheet } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import type { Alive } from "../game/livingTroops";
import type { Splice } from "../game/splice";
import { fillText, formatCount } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { LockedCount } from "./LockedCount";
import { RankTag } from "./RankTag";
import { StatGlyph } from "./TroopFigure";
import "./SpliceStage.css";

interface Props extends Splice {
  readonly state: PlayerState;
  readonly lang: Lang;
}

function Side(props: { readonly lang: Lang; readonly troop: TroopId; readonly alive: Alive }) {
  const { lang, troop, alive } = props;
  const name = centrosomeText(lang, `troop.${troop}.name`);
  const say = (key: PageTextKey): string =>
    fillText(centrosomeText(lang, key), { n: rankOf(troop) });
  return (
    <>
      <span className="splice-figure">
        <TroopIcon id={troop} size={32} alive={alive} />
      </span>
      <span className="splice-words">
        <strong className="splice-name" data-long={name.length > 15 ? "" : undefined}>
          {name}
        </strong>
        <RankTag rank={rankOf(troop)} voice={say("fact.level")} text={say("closing.levelTag")} />
      </span>
    </>
  );
}

function Gain(props: {
  readonly lang: Lang;
  readonly stat: "attack" | "defense";
  readonly from: number;
  readonly to: number;
}) {
  const { lang, stat, from, to } = props;
  const [a, b] = [formatCount(from, lang), formatCount(to, lang)];
  return (
    <span
      className="troop-figure"
      role="img"
      aria-label={fillText(centrosomeText(lang, `splice.voice.${stat}`), { a, b })}
      data-testid={`splice-${stat}`}
    >
      <StatGlyph name={stat} />
      {a}
      <LineIcon name="then" size={20} />
      <span className={to > from ? "splice-better" : undefined}>{b}</span>
    </span>
  );
}

export function SpliceStage({ state, lang, troop, into }: Props) {
  const [from, to] = [troopSheet(troop), troopSheet(into)];
  const label = fillText(centrosomeText(lang, "splice.voice.pair"), {
    from: centrosomeText(lang, `troop.${troop}.name`),
    into: centrosomeText(lang, `troop.${into}.name`),
  });
  return (
    <section className="splice-stage" aria-label={label} data-testid="splice-stage">
      <div className="splice-side" data-testid={`splice-from-${troop}`}>
        <Side {...{ lang, troop }} alive="still" />
      </div>
      <LineIcon name="then" size={24} className="splice-arrow" />
      <div className="splice-side is-target" data-testid={`splice-into-${into}`}>
        <Side lang={lang} troop={into} alive="swim" />
      </div>
      <p className="splice-worth">
        <Gain lang={lang} stat="attack" from={from.attack} to={to.attack} />
        {showsDefense(state) && (
          <Gain lang={lang} stat="defense" from={from.defense} to={to.defense} />
        )}
        <LockedCount lang={lang} locked={lockedIn(state, troop)} testId="splice-locked" />
      </p>
    </section>
  );
}
