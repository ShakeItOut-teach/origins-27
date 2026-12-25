import { donationCost } from "@o27/core";
import type { DonationLot, PlayerState } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { signed } from "../game/facts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PriceFigure } from "./PriceFigure";

const PAID: readonly ResourceId[] = ["sugar", "bricks"];

function Part(props: { readonly id: string; readonly word: string; readonly children: ReactNode }) {
  return (
    <div className="donation-figure" data-testid={`donation-${props.id}`}>
      <span className="donation-value">{props.children}</span>
      <span className="donation-word">{props.word}</span>
    </div>
  );
}

export function DonationDeal(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly count: number;
  readonly deal: DonationLot;
}) {
  const { state, lang, count, deal } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const cost = donationCost();
  return (
    <div className="donation-deal">
      <Part id="cost" word={t("alliance.give.youGive")}>
        {PAID.map((id) => (
          <PriceFigure
            key={id}
            {...{ lang, id }}
            amount={count * cost[id]}
            missing={state.resources[id] < cost[id]}
            className="donation-amount"
            testId={`donation-cost-${id}`}
            brief
          />
        ))}
      </Part>
      <Part id="credits" word={t("alliance.give.youEarn")}>
        <LineIcon name="credits" size={20} />
        {signed(lang, deal.credits)}
      </Part>
      <Part id="research" word={t("alliance.give.itEarns")}>
        <LineIcon name="techs" size={20} />
        {signed(lang, deal.research)}
      </Part>
    </div>
  );
}
