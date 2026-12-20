import { partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CSSProperties } from "react";
import { justEnough, keptToSend, shortfall, verdictOf, worstGuard } from "../game/targetForecast";
import type { Fight, Shortfall, Verdict } from "../game/targetForecast";
import { FORECAST_ICONS, forecastVoice, guardText, missingText, signed } from "../game/cutText";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import type { PartyPick } from "./PartyPicker";
import { TroopIcon } from "./TroopGlyph";
import "./TargetForecast.css";

/**
 * La prévision d'un combat, sous le choix du groupe (prototype v3), en icônes et chiffres (règle du
 * propriétaire du 20/12/2026, ADR 0143) : le verdict et sa marge, deux barres (votre attaque, sa
 * garde), ce qui manque, et trois boutons ronds : le plus petit groupe qui gagne, ajouter ce qui
 * manque, espionner. Les phrases ne sont dites qu'à voix haute ; le « ? » de la carte nomme les
 * icônes. Les chiffres viennent de `core`.
 */
export function TargetForecast(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly fight: Fight;
  readonly pick: PartyPick;
  readonly testId: string;
  /** Espionner, quand la garde est inconnue et qu'on peut espionner. */
  readonly onSpy?: (() => void) | undefined;
}) {
  const { state, lang, fight, pick } = props;
  const t = translate.bind(null, lang);
  const empty = partySize(pick.party) === 0;
  const verdict = empty ? "empty" : verdictOf(fight, pick.party);
  const force = fight.force(pick.party);
  const guard = worstGuard(fight.guard);
  const best = justEnough(fight, state.troops);
  const missing = empty ? null : shortfall(fight, pick.party, state.troops);
  const add = missing?.add ?? null;
  const scale = Math.max(1, force, guard ?? 0);
  const bar = (value: number): CSSProperties => ({ transform: `scaleX(${String(value / scale)})` });
  const margin = guard === null || fight.guard.known === "range" ? null : force - guard;
  return (
    <div className={`forecast is-${verdict}`} data-testid={props.testId} aria-live="polite">
      <p className="forecast-say">{forecastVoice(verdict, margin, lang)}</p>
      <ForecastVerdict verdict={verdict} margin={margin} lang={lang} />
      {guard !== null && (
        <div className="forecast-duel" aria-hidden="true">
          <LineIcon name="attack" size={20} />
          <i className="forecast-bar is-you" style={bar(force)} />
          <b>{formatCount(force, lang)}</b>
          <LineIcon name="guard" size={20} />
          <i className="forecast-bar is-guard" style={bar(guard)} />
          <b>{guardText(fight.guard, lang)}</b>
        </div>
      )}
      {missing !== null && <ForecastNeed missing={missing} lang={lang} />}
      <div className="forecast-actions">
        {best !== null && (
          <button
            type="button"
            className="glyph-button"
            aria-label={t(fight.guard.known === "range" ? "cut.fore.worst" : "cut.fore.justEnough")}
            data-testid="forecast-just"
            onClick={() => {
              pick.setKept(keptToSend(state.troops, best));
            }}
          >
            <LineIcon name="fit" />
          </button>
        )}
        {add !== null && (
          <button
            type="button"
            className="glyph-button"
            aria-label={t("cut.fore.add")}
            data-testid="forecast-add"
            onClick={() => {
              pick.setKept({ ...pick.kept, [add.troop]: pick.kept[add.troop] - add.count });
            }}
          >
            <LineIcon name="add" />
          </button>
        )}
        {fight.guard.known === "none" && props.onSpy !== undefined && (
          <button
            type="button"
            className="glyph-button"
            aria-label={t("cut.fore.spy")}
            data-testid="forecast-spy"
            onClick={props.onSpy}
          >
            <LineIcon name="spy" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Ce qui manque, en chiffres : l'attaque qui manque, et la cellule fille à ajouter. */
function ForecastNeed({ missing, lang }: { readonly missing: Shortfall; readonly lang: Lang }) {
  const add = missing.add;
  return (
    <p className="forecast-missing" data-testid="forecast-missing">
      <span className="forecast-say">{missingText(missing, lang)}</span>
      <span className="forecast-need" aria-hidden="true">
        <LineIcon name="attack" size={20} />
        <b>{signed(-missing.need, lang)}</b>
        {add !== null && (
          <>
            <b>{signed(add.count, lang)}</b>
            <TroopIcon id={add.troop} />
          </>
        )}
      </span>
    </p>
  );
}

/** Le verdict en icône, et sa marge signée quand elle se connaît ; rien pour un groupe vide. */
function ForecastVerdict(props: {
  readonly verdict: Verdict | "empty";
  readonly margin: number | null;
  readonly lang: Lang;
}) {
  const icon = FORECAST_ICONS[props.verdict];
  if (icon === null) return null;
  return (
    <p className="forecast-verdict" aria-hidden="true" data-testid="forecast-verdict">
      <LineIcon name={icon} />
      {props.margin !== null && <b>{signed(props.margin, props.lang)}</b>}
    </p>
  );
}
