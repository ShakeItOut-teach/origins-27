import type { TextKey } from "@o27/data";
import { line } from "../game/facts";
import type { Camp, CampHero, CampTroop, Facing } from "../game/battleReport";
import { levelFact } from "../game/heroFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactGlyph, FactView } from "./FactView";
import { HeroMedal, HeroStars } from "./HeroPlate";
import { RelationMark } from "./RelationMark";
import { TroopIcon } from "./TroopGlyph";
import "./BattleFacing.css";

export function BattleFacing({ lang, facing }: { readonly lang: Lang; readonly facing: Facing }) {
  return (
    <div
      className={`battle-facing${facing.heroes ? " has-heroes" : ""}`}
      data-testid="battle-facing"
    >
      {facing.camps.map((camp) => (
        <CampView key={camp.id} lang={lang} camp={camp} heroes={facing.heroes} />
      ))}
    </div>
  );
}

function CampView(props: { readonly lang: Lang; readonly camp: Camp; readonly heroes: boolean }) {
  const { lang, camp } = props;
  return (
    <section className="battle-camp" data-testid={`battle-${camp.id}`} data-mine={camp.mine}>
      <h3 className="battle-camp-head">
        <span className="battle-camp-role">{camp.role}</span>
        <span className="battle-camp-name">
          {camp.mine && <FactGlyph icon={line("cell")} />}
          {camp.ally && <RelationMark relation="ally" lang={lang} />}
          {camp.name}
        </span>
      </h3>
      <FactView
        className="battle-camp-force"
        fact={camp.force}
        testId={`battle-force-${camp.id}`}
      />
      {props.heroes && <HeroView lang={lang} hero={camp.hero} />}
      <TroopsView lang={lang} troops={camp.troops} />
      {camp.lost !== null && (
        <FactView
          className={`battle-camp-lost ${camp.hasLost ? "is-lost" : "is-spared"}`}
          fact={camp.lost}
          testId={`battle-losses-${camp.id}`}
        />
      )}
    </section>
  );
}

function HeroView({ lang, hero }: { readonly lang: Lang; readonly hero: CampHero | null }) {
  if (hero === null) {
    return (
      <p className="battle-camp-none" data-testid="battle-no-hero">
        {translate(lang, "battle.camp.noHero")}
      </p>
    );
  }
  return (
    <div className="battle-hero" data-testid="battle-hero">
      <HeroMedal hero={hero.hero} />
      <div className="battle-hero-text">
        <span className="battle-hero-name">{hero.name}</span>
        <span className="battle-hero-rarity">{hero.rarity}</span>
        <span className="battle-hero-line">
          <FactView fact={levelFact(lang, hero.level)} />
          {hero.bonus !== null && <FactView fact={hero.bonus} />}
        </span>
      </div>
      <HeroStars stars={hero.stars} lang={lang} />
    </div>
  );
}

function TroopsView(props: { readonly lang: Lang; readonly troops: readonly CampTroop[] }) {
  const t = (key: TextKey): string => translate(props.lang, key);
  if (props.troops.length === 0) {
    return (
      <p className="battle-camp-none" data-testid="battle-no-troops">
        {t("battle.camp.noTroops")}
      </p>
    );
  }
  return (
    <table className="battle-troops">
      <thead>
        <tr>
          <th scope="col">
            <span className="voice-only">{t("battle.col.troop")}</span>
          </th>
          <th scope="col">
            <FactView fact={{ label: t("battle.col.count"), parts: [{ icon: line("cells") }] }} />
          </th>
          <th scope="col">
            <FactView fact={{ label: t("battle.col.lost"), parts: [{ icon: line("fallen") }] }} />
          </th>
        </tr>
      </thead>
      <tbody>
        {props.troops.map((entry) => (
          <tr key={entry.troop} data-testid="battle-troop">
            <th scope="row">
              <span role="img" aria-label={entry.name} className="battle-troop">
                <TroopIcon id={entry.troop} size={32} />
              </span>
            </th>
            <td>{entry.count}</td>
            <td className={entry.hasLost ? "is-lost" : "is-spared"}>{entry.lost}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
