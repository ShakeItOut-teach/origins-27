import type { OrderResult, PlayerState } from "@o27/core";
import { essencesOf, essencesOpen, followRefusal } from "@o27/core/hero-page";
import type { HeroId, Order } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { FOLLOW_REASONS, useFollowRefused } from "../game/followRefused";
import { heroName } from "../game/heroView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { WaitBadge } from "./WaitBadge";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly onSaid: (said: string) => void;
}

function Followed({ lang, chosen }: { readonly lang: Lang; readonly chosen: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (chosen) root.current?.focus({ preventScroll: true });
  }, [chosen]);
  return (
    <span ref={root} className="hero-followed" tabIndex={-1} data-testid="hero-followed">
      <LineIcon name="done" size={20} />
      {translate(lang, "essence.followed")}
    </span>
  );
}

export function HeroFollow({ state, lang, hero, send, onSaid }: Props) {
  const [refused, tell] = useFollowRefused(hero);
  const [chosen, setChosen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const why = useRef<HTMLParagraphElement>(null);
  const reason = followRefusal(state.heroes, hero);
  const said = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!refused) return;
    (button.current ?? why.current)?.focus({ preventScroll: true });
    (said.current ?? why.current)?.scrollIntoView({ block: "nearest" });
  }, [refused, reason]);
  if (!essencesOpen(state)) return null;
  const { followed, waiting } = essencesOf(state.heroes);
  if (followed === hero) return <Followed lang={lang} chosen={chosen} />;
  if (reason !== null)
    return refused ? (
      <p
        ref={why}
        className="hero-follow-full"
        role="alert"
        tabIndex={-1}
        data-testid="follow-refused"
      >
        {translate(lang, FOLLOW_REASONS[reason])}
      </p>
    ) : null;
  const follow = (): void => {
    const accepted = send({ type: "followHero", hero }).ok;
    tell(hero, accepted);
    setChosen(accepted);
    if (accepted)
      onSaid(fillText(translate(lang, "essence.saidFollowed"), { name: heroName(lang, hero) }));
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        className="button button-quiet hero-follow"
        data-testid="hero-follow"
        onClick={follow}
      >
        {translate(lang, "essence.follow")}
        <WaitBadge
          waiting={waiting > 0 ? { count: 1, tone: "reward" } : undefined}
          on="button"
          testId="follow-dot"
        />
      </button>
      {refused && (
        <span ref={said} className="hero-follow-refused" role="alert" data-testid="follow-refused">
          {translate(lang, "essence.refused")}
        </span>
      )}
    </>
  );
}
