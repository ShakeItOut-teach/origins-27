import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import type { Order, TextKey } from "@o27/data";
import { followSeen, followWaits } from "../game/followWait";
import { collectionFact } from "../game/heroFacts";
import { amberFact } from "../game/heroPurse";
import { collectionCount } from "../game/heroView";
import { anyStarReady } from "../game/starList";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen, isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { MarchRows } from "./MarchRows";
import { StarDot } from "./StarDot";
import { WaitBadge } from "./WaitBadge";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onCollection: () => void;
  readonly onOrder: (order: Order) => boolean;
  readonly help: ReactNode;
  readonly children?: ReactNode;
}

export function HeroTeam(props: Props) {
  const { state, lang, onOrder } = props;
  const count = collectionCount(state.heroes);
  const collection = collectionFact(lang, count.found, count.all);
  const t = (key: TextKey): string => translate(lang, key);
  const door = fillText(t("hero.collectionDoor"), { count: collection.label });
  const stars = anyStarReady(state);
  const waits = followWaits(state);
  const told = stars ? t("purse.ready") : waits ? t("essence.choose") : null;
  return (
    <section className="hero-team" data-testid="hero-team">
      {isOrderOpen("setMarch", state.tier) && <MarchRows {...{ state, lang, onOrder }} />}
      <div className="hero-team-line">
        <button
          type="button"
          className="link-button hero-door"
          aria-label={told === null ? door : fillText(t("purse.both"), { a: door, b: told })}
          data-testid="hero-collection-door"
          onClick={() => {
            followSeen(state);
            props.onCollection();
          }}
        >
          <FactView fact={collection} />
          <GoMark />
          <StarDot shown={stars} lang={lang} on="page" />
          <WaitBadge
            waiting={waits && !stars ? { count: 1, tone: "reward" } : undefined}
            on="page"
            testId="follow-dot"
          />
        </button>
        {isVisible("heroGrowth", state.tier) && (
          <FactView fact={amberFact(lang, state.heroes.amber)} className="hero-amber" />
        )}
        {props.help}
      </div>
      {props.children}
    </section>
  );
}
