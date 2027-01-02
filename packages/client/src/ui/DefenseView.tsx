import { partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { contenders } from "@o27/core/hero-page";
import { TROOP_IDS } from "@o27/data";
import type { Order } from "@o27/data";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { cellsBlocked } from "../game/sortieText";
import { line, legendOf } from "../game/facts";
import type { LegendEntry } from "../game/facts";
import { joinLegend, stripLegend } from "../game/heroStrip";
import { heroName } from "../game/heroView";
import { marchText } from "../game/marchText";
import { useArrived } from "../game/pageFrame";
import { arrivalLegend } from "../game/sheetLegend";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { ArrivalGains } from "./ArrivalGains";
import { DefensePanel } from "./DefensePanel";
import { GuardSheet } from "./GuardSheet";
import { HeroStrip } from "./HeroStrip";
import { HeroSwap } from "./HeroSwap";
import { IconLegend, LegendButton } from "./IconLegend";
import { LeadFigure } from "./LeadFigure";
import { PageHead } from "./PageHead";
import { TroopIcon } from "./TroopGlyph";
import "./DefenseView.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly incoming: ReactNode;
  readonly onOrder: (order: Order) => boolean;
  readonly onChests: () => void;
}

function Defender({ state, lang, onOrder, onChests }: Props) {
  const id = useId();
  const hero = state.heroes.defense;
  return (
    <section className="guard-part" aria-labelledby={id} data-testid="guard-hero">
      <h3 id={id}>{marchText(lang, "guard.hero")}</h3>
      {contenders(state, "defense").length > 0 ? (
        <>
          <div className="guard-lead">
            <LeadFigure {...{ hero, lang }} stage="place" />
            {hero !== null && <strong>{heroName(lang, hero)}</strong>}
          </div>
          <HeroSwap {...{ state, lang, onOrder }} slot="defense" gesture="heroPlaced">
            {(ask) => (
              <HeroStrip {...{ state, lang }} slot="defense" gesture="heroPlaced" onOrder={ask} />
            )}
          </HeroSwap>
        </>
      ) : (
        <button type="button" className="button button-quiet" onClick={onChests}>
          {translate(lang, "hero.toChests")}
        </button>
      )}
    </section>
  );
}

function Guards(props: Pick<Props, "state" | "lang"> & { readonly onChange: () => void }) {
  const { state, lang, onChange } = props;
  const id = useId();
  const placed = TROOP_IDS.filter((troop) => state.guards[troop] > 0);
  const empty = partySize(state.troops) === 0 ? cellsBlocked(state, lang) : null;
  return (
    <section className="guard-part" aria-labelledby={id} data-testid="guard-cells">
      <h3 id={id}>{marchText(lang, "guard.placed")}</h3>
      {placed.length === 0 ? (
        <p className="away-hint">{marchText(lang, "guard.none")}</p>
      ) : (
        <ul className="guard-list">
          {placed.map((troop) => (
            <li key={troop} data-testid={`guard-${troop}`}>
              <TroopIcon id={troop} size={32} />
              <span className="voice-only">{translate(lang, `troop.${troop}.name`)}</span>
              <b>{formatCount(state.guards[troop], lang)}</b>
            </li>
          ))}
        </ul>
      )}
      <p className="away-hint">{empty ?? marchText(lang, "guard.home")}</p>
      <button
        type="button"
        className="button"
        disabled={empty !== null}
        data-testid="guard-change"
        onClick={onChange}
      >
        {marchText(lang, "guard.change")}
      </button>
    </section>
  );
}

const pageLegend = (state: PlayerState, lang: Lang): LegendEntry[] =>
  joinLegend(
    lang,
    legendOf(lang, [line("defense"), line("cells")]),
    stripLegend(lang, state, "defense"),
  );

export function DefenseView(props: Props) {
  const { state, lang, onOrder, incoming } = props;
  const legend = useLegend("legendDefend");
  const arrived = useArrived();
  const [placing, setPlacing] = useState(false);
  return (
    <section className="rivals" data-testid="rivals-defense">
      <PageHead
        title={translate(lang, "rub.defense")}
        help={<LegendButton legend={legend} label={translate(lang, "legend.open")} />}
      />
      <IconLegend
        legend={legend}
        label={translate(lang, "legend.title")}
        entries={legend.open ? arrivalLegend(state, arrived, lang, pageLegend(state, lang)) : []}
        lead={<ArrivalGains {...{ state, lang }} />}
      >
        <p>{marchText(lang, "guard.stays")}</p>
      </IconLegend>
      <DefensePanel {...{ state, lang, onOrder, incoming }}>
        <Defender {...props} />
        <Guards
          {...{ state, lang }}
          onChange={() => {
            setPlacing(true);
          }}
        />
      </DefensePanel>
      {placing && (
        <GuardSheet
          {...{ state, lang, onOrder }}
          onClose={() => {
            setPlacing(false);
          }}
        />
      )}
    </section>
  );
}
