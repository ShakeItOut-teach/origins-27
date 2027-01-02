import type { PlayerState } from "@o27/core";
import { marchViews } from "@o27/core/marches-page";
import type { MarchView } from "@o27/core/marches-page";
import { MARCH_MODES } from "@o27/data";
import type { Order } from "@o27/data";
import { useId, useState } from "react";
import { marchFacts, marchName, plannedStatus } from "../game/marchFacts";
import { marchText } from "../game/marchText";
import { heroName } from "../game/heroView";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LeadMedal } from "./LeadMedal";
import { MarchSheet } from "./MarchSheet";
import "./MarchRows.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
}

function MarchRow(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly view: MarchView;
  readonly onOpen: () => void;
}) {
  const { state, lang, view } = props;
  const hero = view.lead ?? view.leadAway;
  return (
    <button
      type="button"
      className="button-quiet march-row"
      data-status={view.status}
      data-testid={`march-${String(view.march + 1)}`}
      onClick={props.onOpen}
    >
      <LeadMedal hero={hero} />
      <span className="march-who">
        <strong>{marchName(lang, view.march)}</strong>
        <small>{hero === null ? marchText(lang, "march.noHero") : heroName(lang, hero)}</small>
      </span>
      <span className="march-status">{plannedStatus(lang, state, view)}</span>
      <span className="march-facts">
        {marchFacts(lang, view).map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
      </span>
    </button>
  );
}

export function MarchRows({ state, lang, onOrder }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  const mode = state.marches.custom ? "custom" : "balanced";
  return (
    <section className="march-list" aria-labelledby={id} data-testid="marches">
      <div className="march-head">
        <label id={id} htmlFor={`${id}-mode`}>
          {marchText(lang, "march.all")}
        </label>
        <select
          id={`${id}-mode`}
          value={mode}
          data-testid="march-mode"
          onChange={(event) => {
            const next = MARCH_MODES.find((one) => one === event.target.value);
            if (next !== undefined) onOrder({ type: "setMarchMode", mode: next });
          }}
        >
          {MARCH_MODES.map((one) => (
            <option key={one} value={one}>
              {marchText(lang, `march.${one}`)}
            </option>
          ))}
        </select>
      </div>
      {marchViews(state).map((view) => (
        <MarchRow
          key={view.march}
          {...{ state, lang, view }}
          onOpen={() => {
            setOpen(view.march);
          }}
        />
      ))}
      {open !== null && (
        <MarchSheet
          {...{ state, lang, onOrder }}
          march={open}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </section>
  );
}
