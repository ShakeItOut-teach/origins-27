import { apexOffer, closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useId } from "react";
import { apexPath, apexReady } from "../game/apexRace";
import { useLevelPaths } from "../game/levelWays";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { costLineIcons } from "../game/priceIcons";
import { legendOf } from "../game/facts";
import { CostLine } from "./CostLine";
import { ClosedPath } from "./ClosedPath";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { ScreenLegend } from "./ScreenLegend";
import { StorageHint } from "./StorageHint";
import { WaitBadge } from "./WaitBadge";
import "./ApexRace.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

/**
 * La jauge de l'APEX, « le 20 sur 20 » (BP-04) : une marque par organite, pleine pour chacun au
 * niveau, et le compte en toutes lettres à côté (G-57).
 */
function ApexGauge({ state, lang }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const path = apexPath(state);
  const nameId = useId();
  const count = fillText(t("apex.pathCount"), { done: path.done, total: path.total });
  return (
    <div className="apex-gauge" data-testid="apex-gauge">
      <p className="apex-gauge-head">
        <span id={nameId} className="apex-gauge-name">
          {fillText(t("apex.path"), { level: path.level })}
        </span>
        <span className="apex-gauge-count" data-testid="apex-gauge-count">
          {count}
        </span>
      </p>
      <div
        className="apex-gauge-marks"
        role="progressbar"
        aria-labelledby={nameId}
        aria-valuemin={0}
        aria-valuemax={path.total}
        aria-valuenow={path.done}
        aria-valuetext={count}
      >
        {Array.from({ length: path.total }, (_, index) => (
          <span key={index} className={`apex-gauge-mark${index < path.done ? " is-done" : ""}`} />
        ))}
      </div>
    </div>
  );
}

/** Au plus autant d'organites nommés dans le bloc collé : il garde la gravure visible au téléphone. */
const NAMED = 2;

/**
 * Sortir des eaux, collé en bas de l'écran (ADR 0085) : la jauge, ce qui retient encore, le prix
 * et le bouton se voient sans défiler. Un bouton éteint dit juste au-dessus pourquoi (G-13) : la
 * zone d'abord, puis les premiers organites qui manquent, en liens (G-38), « et n autres » menant
 * à la liste complète ; les ressources qui manquent, une fois le reste prêt.
 */
export function ApexDeparture(
  props: Props & {
    readonly onOrder: (order: Order) => boolean;
    /** Ouvre la fiche de la Réserve, quand elle est trop petite pour le prix. */
    readonly onOpenStore: () => void;
    /** Mène à la liste complète des organites qui manquent, plus haut dans la page. */
    readonly onMoreMissing?: () => void;
  },
) {
  const { state, lang, onOpenStore } = props;
  const offer = apexOffer(state);
  const { missing, done, total } = apexPath(state);
  const waited = missing.length === 0 && done < total ? closedRanks(state)[0] : undefined;
  const { go } = useLevelPaths();
  const wayId = useId();
  const ready = apexReady(state);
  return (
    <div className="apex-departure" data-testid="apex-departure">
      <ApexGauge state={state} lang={lang} />
      {offer.blocked === "zoneClosed" && (
        <p className="apex-departure-refusal" data-testid="apex-status">
          {translate(lang, "apex.needsZone")}
        </p>
      )}
      <MissingBuildings
        lang={lang}
        missing={missing}
        limit={NAMED}
        {...(props.onMoreMissing === undefined ? {} : { onMore: props.onMoreMissing })}
      />
      {waited !== undefined && (
        <ClosedPath
          {...{ lang, id: wayId }}
          level={waited}
          now={state.now}
          onResearch={() => {
            go({ tab: "evolve", rubric: "troops" });
          }}
        />
      )}
      <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
      {offer.blocked === null && <MissingHint state={state} cost={offer.cost} lang={lang} brief />}
      <CostLine
        state={state}
        cost={offer.cost}
        lang={lang}
        durationMs={offer.durationMs}
        testId="apex-cost"
      />
      <button
        type="button"
        className="button"
        disabled={!ready}
        data-testid="apex-go"
        onClick={() => {
          props.onOrder({ type: "leaveWater" });
        }}
      >
        {translate(lang, "action.leaveWater")}
        <WaitBadge
          waiting={{ count: ready ? 1 : 0, tone: "reward" }}
          on="button"
          testId="apex-go-dot"
        />
      </button>
      <ScreenLegend
        lang={lang}
        gesture="legendApex"
        entries={() => legendOf(lang, costLineIcons(offer.cost, true))}
        testId="apex-legend"
      />
    </div>
  );
}
