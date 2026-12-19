import { partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CSSProperties } from "react";
import { justEnough, keptToSend, shortfall, verdictOf, worstGuard } from "../game/targetForecast";
import type { Fight } from "../game/targetForecast";
import { forecastWords, guardText, missingText } from "../game/cutText";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import type { PartyPick } from "./PartyPicker";
import "./TargetForecast.css";

/**
 * La prévision d'un combat, sous le choix du groupe (prototype v3) : le verdict, les deux barres
 * (votre attaque, sa garde), et la façon d'y arriver : « Juste assez » prend le plus petit groupe
 * qui gagne, « Ajouter » complète ce qui manque. Contre un autre joueur sans espionnage, la garde
 * est inconnue : la fiche invite d'abord à espionner. Les chiffres viennent de `core`.
 */
export function TargetForecast(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly fight: Fight;
  readonly pick: PartyPick;
  readonly testId: string;
  /** « Espionner d'abord », quand la garde est inconnue et qu'on peut espionner. */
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
  const words = forecastWords(verdict, force - (guard ?? 0), lang);
  return (
    <div className={`forecast is-${verdict}`} data-testid={props.testId} aria-live="polite">
      <p className="forecast-kicker">{t("cut.fore")}</p>
      <p className="forecast-verdict">{words.title}</p>
      <p className="forecast-text">{words.text}</p>
      {guard !== null && (
        <div className="forecast-duel" aria-hidden="true">
          <span>{t("cut.fore.you")}</span>
          <i className="forecast-bar is-you" style={bar(force)} />
          <b>{formatCount(force, lang)}</b>
          <span>{t(fight.guard.known === "range" ? "cut.fore.guard" : "cut.fore.force")}</span>
          <i className="forecast-bar is-guard" style={bar(guard)} />
          <b>{guardText(fight.guard, lang)}</b>
        </div>
      )}
      {missing !== null && (
        <p className="forecast-missing" data-testid="forecast-missing">
          {missingText(missing, lang)}
        </p>
      )}
      <div className="forecast-actions">
        {best !== null && (
          <button
            type="button"
            className="button button-quiet"
            data-testid="forecast-just"
            onClick={() => {
              pick.setKept(keptToSend(state.troops, best));
            }}
          >
            {t(fight.guard.known === "range" ? "cut.fore.worst" : "cut.fore.justEnough")}
          </button>
        )}
        {add !== null && (
          <button
            type="button"
            className="button button-quiet"
            data-testid="forecast-add"
            onClick={() => {
              pick.setKept({ ...pick.kept, [add.troop]: pick.kept[add.troop] - add.count });
            }}
          >
            <LineIcon name="add" size={20} />
            {t("cut.fore.add")}
          </button>
        )}
        {fight.guard.known === "none" && props.onSpy !== undefined && (
          <button type="button" className="button" data-testid="forecast-spy" onClick={props.onSpy}>
            {t("cut.fore.spy")}
          </button>
        )}
      </div>
    </div>
  );
}
