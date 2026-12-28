import type { PlayerState } from "@o27/core";
import { essencesOf, essencesOpen, followRefusal } from "@o27/core/hero-page";
import type { HeroId } from "@o27/data";
import { essenceWays } from "../game/essenceGains";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";

const REASONS = { tooRare: "essence.mythic", maxStars: "essence.full" } as const;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
}

export function FightEssences({ state, lang, hero }: Props) {
  if (!essencesOpen(state)) return null;
  const refusal = followRefusal(state.heroes, hero);
  if (refusal !== null) return <p data-testid="essence-no">{translate(lang, REASONS[refusal])}</p>;
  const isFollowed = essencesOf(state.heroes).followed === hero;
  return (
    <>
      <p>{translate(lang, isFollowed ? "essence.rule" : "essence.ruleFree")}</p>
      <dl className="hero-lines" data-testid="essence-ways">
        {essenceWays(lang, state).map((way) => (
          <div key={way.source}>
            <dt>{way.name}</dt>
            <dd>
              <FactView fact={way.gain} />
              <FactView fact={way.today} />
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
