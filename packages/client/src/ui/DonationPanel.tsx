import { allianceView, donationCost, donationPlan, donationsBackAt } from "@o27/core";
import type { DonationPlan, PlayerState } from "@o27/core";
import type { AllianceTechId, Order, TextKey } from "@o27/data";
import { useId, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { pillButton, plainButton } from "../game/buttonKind";
import {
  advisedTimes,
  canAdvise,
  donationLegend,
  gainFacts,
  gaugeParts,
  techGauge,
} from "../game/donation";
import type { TechGauge } from "../game/donation";
import { isTooSoon } from "../game/doubleSend";
import { useLevelPaths } from "../game/levelWays";
import { useOpenOrganelle } from "../game/organelleOpener";
import { withinRange } from "../game/sliderCount";
import { countOf, fillText, formatCount, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Gift, Given } from "../game/useGiven";
import { useLegend } from "../game/useLegend";
import { DonationDeal } from "./DonationDeal";
import { DonationSlider } from "./DonationSlider";
import { IconLegend, LegendButton } from "./IconLegend";
import { LineFact } from "./LineFact";
import { LineIcon } from "./LineIcon";
import { SheetLevel } from "./SheetLevel";
import { TroopRefusal } from "./TroopRefusal";
import "./TroopTray.css";
import "./DonationFigure.css";
import "./DonationPanel.css";

interface Shared {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly tech: AllianceTechId;
}

interface Props extends Shared {
  readonly asked: number;
  readonly given: Given | null;
  readonly onAsked: (count: number) => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onGive: (gift: Gift, from: HTMLElement) => void;
}

function Head(
  props: Shared & {
    readonly gauge: TechGauge;
    readonly legend: ReturnType<typeof useLegend>;
    readonly onOrder: Props["onOrder"];
  },
) {
  const { state, lang, tech, gauge, legend } = props;
  const advise = plainButton("icon");
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="donation-head">
      <div className="donation-title" aria-live="polite" aria-atomic="true">
        <h3 className="donation-name" data-testid="donation-name">
          {t(`alliance.tech.${tech}.name`)}
        </h3>
        <SheetLevel lang={lang} level={gauge.level} testId="donation-level" />
      </div>
      {allianceView(state)?.recommended === tech && (
        <span
          className="donation-times"
          role="img"
          aria-label={t("label.recommended")}
          data-testid="donation-advised"
        >
          {advisedTimes(lang)}
        </span>
      )}
      {canAdvise(state, tech) && (
        <button
          type="button"
          {...advise}
          className={`${advise.className} donation-advise`}
          aria-label={t("action.recommend")}
          data-testid={`recommend-${tech}`}
          onClick={() => {
            props.onOrder({ type: "recommend", tech });
          }}
        >
          <LineIcon name="advise" />
        </button>
      )}
      <LegendButton legend={legend} label={t("legend.open")} />
    </div>
  );
}

function Worth({ state, lang, tech, level }: Shared & { readonly level: number }) {
  const shown = Math.max(1, level);
  return (
    <p className={`donation-worth${level === 0 ? " is-later" : ""}`} data-testid="donation-worth">
      {gainFacts(state, tech, shown, lang).map((fact) => (
        <LineFact key={fact.label} fact={fact} />
      ))}
    </p>
  );
}

function WorthWord({ lang, level }: { readonly lang: Lang; readonly level: number }) {
  return (
    <small>
      {level === 0
        ? fillText(translate(lang, "alliance.give.atLevel"), { n: 1 })
        : translate(lang, "alliance.give.forYou")}
    </small>
  );
}

function Gauge(props: {
  readonly lang: Lang;
  readonly gauge: TechGauge;
  readonly adding: number;
  readonly fresh: number;
}) {
  const { lang, gauge, fresh } = props;
  const { full, added } = gaugeParts(gauge, fresh > 0 ? 0 : props.adding, fresh);
  const style = { "--full": full, "--added": added } as CSSProperties;
  return (
    <p className="donation-gauge" data-testid="donation-gauge">
      <WorthWord lang={lang} level={gauge.level} />
      <span
        className={`donation-bar${fresh > 0 ? " is-fresh" : ""}`}
        style={style}
        aria-hidden="true"
      />
      <span className="donation-points">{countOf(lang, gauge.points, gauge.need)}</span>
    </p>
  );
}

function Slot(
  props: Shared & {
    readonly id: string;
    readonly plan: DonationPlan;
    readonly count: number;
    readonly onAsked: (count: number) => void;
  },
) {
  const { state, lang, plan, id } = props;
  const paths = useLevelPaths();
  const openOrganelle = useOpenOrganelle();
  let content: ReactNode = (
    <DonationSlider
      lang={lang}
      value={props.count}
      max={plan.lots.length}
      onValue={props.onAsked}
    />
  );
  if (plan.refusal === "insufficient")
    content = (
      <TroopRefusal
        {...{ state, lang, id }}
        full={false}
        cost={donationCost()}
        onOpen={openOrganelle}
        onGo={paths.go}
      />
    );
  else if (plan.refusal !== null)
    content = (
      <p id={id} className="donation-spent" data-testid="donation-spent">
        {translate(lang, "alliance.give.spent")}
      </p>
    );
  return <div className="donation-slot">{content}</div>;
}

function goText(state: PlayerState, lang: Lang, plan: DonationPlan, count: number): string {
  const back = plan.refusal === "donationsDone" ? donationsBackAt(state) : null;
  if (back !== null)
    return fillText(translate(lang, "alliance.give.later"), {
      t: formatCountdown(back - state.now, lang),
    });
  if (count === 1) return translate(lang, "action.donate");
  return fillText(translate(lang, "alliance.give.many"), { n: formatCount(count, lang) });
}

function Give(props: Props & { readonly gauge: TechGauge }) {
  const { state, lang, tech, gauge, given, onOrder } = props;
  const why = useId();
  const lastLot = useRef<number | null>(null);
  const plan = donationPlan(state, tech);
  const most = plan.lots.length;
  const count = withinRange(props.asked, { min: 1, max: Math.max(1, most) });
  const lot = plan.lots[count - 1];
  const go = pillButton("main");
  return (
    <>
      <Gauge
        {...{ lang, gauge }}
        adding={lot?.research ?? 0}
        fresh={given?.tech === tech ? given.research : 0}
      />
      <Slot {...{ state, lang, tech, plan, count }} id={why} onAsked={props.onAsked} />
      <DonationDeal {...{ state, lang }} deal={lot ?? plan.single} />
      <button
        type="button"
        {...go}
        className={`${go.className} donation-go`}
        disabled={lot === undefined}
        aria-describedby={lot === undefined ? why : undefined}
        data-testid={`donate-${tech}`}
        onClick={(event) => {
          if (lot === undefined || isTooSoon(lastLot.current, event.timeStamp)) return;
          lastLot.current = count > 1 ? event.timeStamp : null;
          if (onOrder({ type: "donate", tech, count }))
            props.onGive({ count, ...lot }, event.currentTarget);
        }}
      >
        {goText(state, lang, plan, count)}
      </button>
    </>
  );
}

export function DonationPanel(props: Props) {
  const { state, lang, tech, onOrder } = props;
  const legend = useLegend("legendDonate", tech);
  const gauge = techGauge(allianceView(state)?.tech[tech] ?? 0);
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <section
      className="donation-panel"
      aria-label={t(`alliance.tech.${tech}.name`)}
      data-testid="donation-panel"
    >
      <IconLegend
        legend={legend}
        label={t("legend.title")}
        entries={legend.open ? donationLegend(state, tech, lang) : []}
        lead={
          legend.open &&
          !gauge.maxed && (
            <p className="donation-next" data-testid="donation-next">
              {fillText(t("gain.nextLevel"), { n: gauge.level + 1 })}
              {gainFacts(state, tech, gauge.level + 1, lang).map((fact) => (
                <LineFact key={fact.label} fact={fact} />
              ))}
            </p>
          )
        }
      />
      <Head {...{ state, lang, tech, gauge, legend, onOrder }} />
      <Worth {...{ state, lang, tech }} level={gauge.level} />
      {gauge.maxed ? (
        <>
          <p className="donation-gauge">
            <WorthWord lang={lang} level={gauge.level} />
          </p>
          <p className="donation-top" data-testid="donation-top">
            <LineIcon name="done" size={20} />
            {t("alliance.give.top")}
          </p>
        </>
      ) : (
        <Give key={tech} {...props} gauge={gauge} />
      )}
    </section>
  );
}
