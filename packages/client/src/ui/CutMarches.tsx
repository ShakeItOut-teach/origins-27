import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { marchCount, marches, marchesLeft, marchLegend } from "../game/marches";
import type { March } from "../game/marches";
import { marchesFocus } from "../game/marchesFocus";
import type { CutTarget } from "../game/cutTargets";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { ScreenLegend } from "./ScreenLegend";
import { SheetFrame } from "./SheetFrame";
import "./CutMarches.css";

export function CutMarches(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly targetOf: (id: string) => CutTarget | undefined;
  readonly onTarget: (id: string) => void;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang } = props;
  return (
    <SheetFrame
      title={translate(lang, "map.layer.marches")}
      testId="marches-sheet"
      closeLabel={translate(lang, "action.close")}
      onClose={props.onClose}
      returnFocus={() => marchesFocus(document)}
      side
    >
      <ul className="marches">
        {marches(state, props.targetOf, lang).map((march) => (
          <MarchRow
            key={march.id}
            march={march}
            lang={lang}
            onTarget={props.onTarget}
            onOrder={props.onOrder}
          />
        ))}
      </ul>
      <p
        className="marches-left"
        role="img"
        aria-label={marchesLeft(state, lang)}
        data-testid="marches-left"
      >
        <LineIcon name="march" size={20} />
        {marchCount(state, lang)}
      </p>
      <ScreenLegend
        lang={lang}
        gesture="legendMarches"
        entries={() => marchLegend(lang, state.tier)}
        testId="marches-legend"
      />
    </SheetFrame>
  );
}

function MarchRow(props: {
  readonly march: March;
  readonly lang: Lang;
  readonly onTarget: (id: string) => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { march, lang } = props;
  const { recall } = march;
  const label = translate(lang, "action.cancelExpedition");
  return (
    <li data-testid="march-row">
      {march.opens ? (
        <button
          type="button"
          className="cut-row"
          aria-label={march.voice}
          onClick={() => {
            props.onTarget(march.id);
          }}
        >
          <MarchLine march={march} lang={lang} />
        </button>
      ) : (
        <div className="cut-row" role="img" aria-label={march.voice}>
          <MarchLine march={march} lang={lang} />
        </div>
      )}
      {recall !== null && (
        <button
          type="button"
          className="button button-quiet button-small"
          aria-label={fillText(translate(lang, "cut.statusTime"), { s: label, t: march.name })}
          data-testid="march-recall"
          onClick={() => {
            props.onOrder(recall);
          }}
        >
          {label}
        </button>
      )}
    </li>
  );
}

function MarchLine({ march, lang }: { readonly march: March; readonly lang: Lang }) {
  return (
    <>
      <img src={march.art} alt="" draggable={false} loading="lazy" decoding="async" />
      <span className="cut-row-name" aria-hidden="true">
        {march.name}
        <small>
          {march.auto && <LineIcon name="cycle" size={20} />}
          {march.phase === "out" && <LineIcon name="approach" size={20} />}
          {march.phase === "fight" && <LineIcon name="clash" size={20} />}
          {march.backMs === null ? (
            <span>{translate(lang, "versus.waiting")}</span>
          ) : (
            <span className="march-back">
              <LineIcon name="homeward" size={20} />
              {formatDuration(march.backMs, lang)}
            </span>
          )}
        </small>
      </span>
    </>
  );
}
