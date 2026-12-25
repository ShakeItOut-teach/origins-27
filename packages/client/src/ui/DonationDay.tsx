import { allianceToday, donationCost, donationsPerDay, givenToday } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { signed } from "../game/facts";
import { shownResources } from "../game/priceIcons";
import {
  fillText,
  formatAmount,
  formatCount,
  formatShort,
  formatSigned,
  translate,
} from "../game/text";
import type { Lang } from "../game/text";
import type { Given } from "../game/useGiven";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import "./DonationFigure.css";

function Figure(props: {
  readonly id: string;
  readonly voice: string;
  readonly word: string;
  readonly change: string | null;
  readonly gain?: boolean;
  readonly counter?: string;
  readonly children: ReactNode;
}) {
  const { change } = props;
  const look = change === null ? "" : props.gain === true ? " is-gain" : " is-change";
  return (
    <div
      className="donation-figure"
      role="img"
      aria-label={props.voice}
      data-testid={`donation-day-${props.id}`}
    >
      <span className="donation-value" data-testid={props.counter}>
        {props.children}
      </span>
      <span className={`donation-word${look}`} data-rest={change === null ? undefined : props.word}>
        {change ?? props.word}
      </span>
    </div>
  );
}

export function DonationDay(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly given: Given | null;
}) {
  const { state, lang, given } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const today = allianceToday(state);
  const most = donationsPerDay(state);
  const left = Math.max(0, most - today.donations);
  const resources = shownResources(donationCost(), true);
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
        <span>
          {formatCount(left, lang)}
          <small>{fillText(t("counter.of"), { n: most })}</small>
        </span>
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
            : resources.map((id) => formatSigned(given.paid[id], lang)).join("  ")
        }
      >
        {resources.map((id) => (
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
        counter="counter-credits"
      >
        <LineIcon name="credits" size={20} />
        {signed(lang, today.donationCredits)}
      </Figure>
    </div>
  );
}
