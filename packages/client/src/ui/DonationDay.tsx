import { allianceToday, donationsPerDay, givenToday } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import type { ReactNode, RefObject } from "react";
import { signed } from "../game/facts";
import type { Given } from "../game/useGiven";
import { fillText, formatAmount, formatCount, formatShort, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";

const PAID: readonly ResourceId[] = ["sugar", "bricks"];

function Figure(props: {
  readonly id: string;
  readonly voice: string;
  readonly word: string;
  readonly change: string | null;
  readonly gain?: boolean;
  readonly target?: RefObject<HTMLDivElement | null>;
  readonly children: ReactNode;
}) {
  const { change } = props;
  const look = change === null ? "" : props.gain === true ? " is-gain" : " is-change";
  return (
    <div
      ref={props.target}
      className="donation-figure"
      role="img"
      aria-label={props.voice}
      data-testid={`donation-day-${props.id}`}
    >
      <span className="donation-value">{props.children}</span>
      <span className={`donation-word${look}`}>{change ?? props.word}</span>
    </div>
  );
}

export function DonationDay(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly given: Given | null;
  readonly target: RefObject<HTMLDivElement | null>;
}) {
  const { state, lang, given } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const today = allianceToday(state);
  const most = donationsPerDay(state);
  const left = Math.max(0, most - today.donations);
  const paid = givenToday(state);
  const credits = formatCount(today.donationCredits, lang);
  return (
    <div className="donation-day" data-testid="donation-day">
      <Figure
        id="left"
        voice={fillText(t("alliance.give.leftVoice"), { n: left, max: most })}
        word={t("alliance.give.left")}
        change={given === null ? null : signed(lang, -given.count)}
      >
        <LineIcon name="give" size={20} />
        {formatCount(left, lang)}
        <small>{fillText(t("slider.most"), { n: most })}</small>
      </Figure>
      <Figure
        id="given"
        voice={fillText(t("alliance.give.givenVoice"), {
          sugar: formatAmount(paid.sugar, lang),
          bricks: formatAmount(paid.bricks, lang),
        })}
        word={t("alliance.give.given")}
        change={
          given === null
            ? null
            : PAID.map((id) =>
                signed(lang, given.paid[id], formatAmount(given.paid[id], lang)),
              ).join("  ")
        }
      >
        {PAID.map((id) => (
          <span key={id} className="donation-amount">
            <ResourceIcon id={id} />
            {formatShort(paid[id], lang)}
          </span>
        ))}
      </Figure>
      <Figure
        id="earned"
        voice={fillText(t("alliance.give.earnedVoice"), { n: credits })}
        word={t("alliance.give.earned")}
        change={given === null ? null : signed(lang, given.credits)}
        gain
        target={props.target}
      >
        <LineIcon name="credits" size={20} />
        {signed(lang, today.donationCredits)}
      </Figure>
    </div>
  );
}
