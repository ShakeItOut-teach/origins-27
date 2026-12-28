import { allianceView } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_BRANCHES, ALLIANCE_TECH_IDS, BALANCE } from "@o27/data";
import type { AllianceTechId, Order, TextKey } from "@o27/data";
import { useState } from "react";
import type { CSSProperties } from "react";
import { chooseTech, gaugeParts, openingTech, techGauge } from "../game/donation";
import { sendLootHome } from "../game/lootFlight";
import { techFact } from "../game/techText";
import { countOf, fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGiven } from "../game/useGiven";
import type { Gift } from "../game/useGiven";
import { DonationDay } from "./DonationDay";
import { DonationPanel } from "./DonationPanel";
import { LineFact } from "./LineFact";
import { Voice } from "./Voice";
import "./DonationFigure.css";
import "./AllianceTechs.css";

const CREDIT_GRAINS = 3;

interface Shared {
  readonly state: PlayerState;
  readonly lang: Lang;
}

function TechRow(
  props: Shared & {
    readonly tech: AllianceTechId;
    readonly total: number;
    readonly advised: boolean;
    readonly picked: boolean;
    readonly onPick: (tech: AllianceTechId) => void;
  },
) {
  const { lang, tech, picked } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const gauge = techGauge(props.total);
  const { full } = gaugeParts(gauge, 0);
  return (
    <button
      type="button"
      className={`tech-row${picked ? " is-picked" : ""}`}
      aria-pressed={picked}
      data-testid={`tech-${tech}`}
      data-level={gauge.level}
      onClick={() => {
        props.onPick(tech);
      }}
    >
      <span className="tech-head">
        <strong>{t(`alliance.tech.${tech}.name`)}</strong>
        <span className="tech-level">
          {fillText(t("alliance.techLevel"), {
            n: gauge.level,
            max: BALANCE.alliance.tech.maxLevel,
          })}
        </span>
      </span>
      <span className="tech-effect">
        <LineFact fact={techFact(lang, tech, gauge.level)} />
        {props.advised && <span className="badge">{t("label.recommended")}</span>}
      </span>
      {!gauge.maxed && (
        <span className="tech-act">
          <span
            className="donation-bar"
            style={{ "--full": full, "--added": 0 } as CSSProperties}
            aria-hidden="true"
          />
          <span className="tech-points">{countOf(lang, gauge.points, gauge.need)}</span>
        </span>
      )}
    </button>
  );
}

function TechList(
  props: Shared & {
    readonly picked: AllianceTechId;
    readonly onPick: (tech: AllianceTechId) => void;
  },
) {
  const { state, lang, picked, onPick } = props;
  const view = allianceView(state);
  if (view === null) return null;
  return ALLIANCE_BRANCHES.map((branch) => (
    <section key={branch} className="branch">
      <h3>{translate(lang, `alliance.branch.${branch}`)}</h3>
      {ALLIANCE_TECH_IDS.filter((id) => BALANCE.alliance.techs[id].branch === branch).map((id) => (
        <TechRow
          key={id}
          {...{ state, lang, onPick }}
          tech={id}
          total={view.tech[id]}
          advised={view.recommended === id}
          picked={picked === id}
        />
      ))}
    </section>
  ));
}

export function AllianceTechs(props: Shared & { readonly onOrder: (order: Order) => boolean }) {
  const { state, lang, onOrder } = props;
  const [choice, setChoice] = useState(() => chooseTech(null, openingTech(state)));
  const { tech: picked, count: asked } = choice;
  const { given, fresh, show } = useGiven();
  const shown = fresh ? given : null;

  const give = (gift: Gift, from: HTMLElement): void => {
    setChoice({ tech: picked, count: 1 });
    show({ ...gift, tech: picked });
    const { left, top, width, height } = from.getBoundingClientRect();
    sendLootHome([
      { kind: "credits", x: left + width / 2, y: top + height / 2, grains: CREDIT_GRAINS },
    ]);
  };
  return (
    <div className="alliance-techs" data-draft={asked > 1 ? "" : undefined}>
      <DonationDay {...{ state, lang }} given={shown} />
      <TechList
        {...{ state, lang, picked }}
        onPick={(tech) => {
          setChoice((last) => chooseTech(last, tech));
        }}
      />
      <DonationPanel
        {...{ state, lang, asked, onOrder }}
        tech={picked}
        given={shown}
        onAsked={(count) => {
          setChoice({ tech: picked, count });
        }}
        onGive={give}
      />
      {given !== null && (
        <Voice key={given.key}>
          {fillText(translate(lang, "alliance.give.done"), {
            n: formatCount(given.count, lang),
            c: formatCount(given.credits, lang),
          })}
        </Voice>
      )}
    </div>
  );
}
