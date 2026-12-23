import { leaderAway, partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CSSProperties } from "react";
import { noteGesture } from "../game/gestures";
import {
  bubbleVerdict,
  justEnough,
  keptToSend,
  shortfall,
  shownGuard,
  verdictOf,
} from "../game/targetForecast";
import type { Fight, Shortfall, Verdict } from "../game/targetForecast";
import {
  bubbleVoice,
  FORECAST_ICONS,
  forecastVoice,
  guardText,
  missingText,
} from "../game/cutText";
import { signed } from "../game/facts";
import { heroName } from "../game/heroView";
import { formatCount, translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { forecastLegend } from "../game/forecastLegend";
import { LazyLegend } from "./LazyLegend";
import { LineIcon } from "./LineIcon";
import type { PartyPick } from "./PartyPicker";
import { TroopIcon } from "./TroopGlyph";
import "./TargetForecast.css";

/**
 * La prévision d'un combat, sous le choix du groupe (prototype v3), en icônes et chiffres (règle du
 * propriétaire du 20/12/2026, ADR 0143) : le verdict et sa marge, deux barres (votre attaque, sa
 * garde), ce qui manque, ce que donne la bulle attrapée, et trois boutons ronds : le plus petit groupe qui gagne, ajouter ce qui
 * manque, espionner. Les phrases ne sont dites qu'à voix haute ; son « ? » nomme les icônes,
 * dans la fiche même. Les chiffres viennent de `core`.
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
  const empty = partySize(pick.party) === 0;
  const verdict = empty ? "empty" : verdictOf(fight, pick.party);
  const force = fight.force(pick.party);
  // La garde au pire, ou la défense du rapport d'un espion (un repère : marge, jamais de verdict).
  const guard = shownGuard(fight.guard);
  const best = justEnough(fight, state.troops);
  const missing = empty ? null : shortfall(fight, pick.party, state.troops);
  const add = missing?.add ?? null;
  const scale = Math.max(1, force, guard ?? 0);
  const bar = (value: number): CSSProperties => ({ transform: `scaleX(${String(value / scale)})` });
  const margin = guard === null || fight.guard.known === "range" ? null : force - guard;
  const leader = leaderAway(state) ? state.heroes.offense : null;
  return (
    <>
      {leader !== null && (
        <p className="account-note" data-testid="leader-away">
          {fillText(translate(lang, "hero.leads"), { h: heroName(lang, leader) })}
        </p>
      )}
      <div className={`forecast is-${verdict}`} data-testid={props.testId} aria-live="polite">
        <p className="voice-only">{forecastVoice(verdict, margin, lang)}</p>
        <ForecastVerdict verdict={verdict} margin={margin} lang={lang} />
        {guard !== null && (
          <div className="forecast-duel" aria-hidden="true" data-testid="forecast-duel">
            <LineIcon name="attack" size={20} />
            <i className="forecast-bar is-you" style={bar(force)} />
            <b>{formatCount(force, lang)}</b>
            <LineIcon name="defense" size={20} />
            <i className="forecast-bar is-guard" style={bar(guard)} />
            <b>{guardText(fight.guard, lang)}</b>
          </div>
        )}
        {missing !== null && <ForecastNeed missing={missing} lang={lang} />}
        {guard !== null && !empty && <ForecastBubble fight={fight} pick={pick} lang={lang} />}
        <ForecastActions {...props} best={best} add={add} />
      </div>
      {/* Hors de la zone qui s'annonce : ouvrir la légende ne relit pas la prévision. */}
      <LazyLegend
        lang={lang}
        gesture="legendForecast"
        entries={() => forecastLegend(lang, state.tier)}
        testId="forecast-legend"
      />
    </>
  );
}

type Party = Parameters<Fight["force"]>[0];

/** Les trois boutons ronds : le plus petit groupe qui gagne, ajouter ce qui manque, espionner. */
function ForecastActions(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly fight: Fight;
  readonly pick: PartyPick;
  readonly best: Party | null;
  readonly add: Shortfall["add"];
  readonly onSpy?: (() => void) | undefined;
}) {
  const { pick, best, add, fight } = props;
  const t = translate.bind(null, props.lang);
  return (
    <div className="forecast-actions">
      {best !== null && (
        <button
          type="button"
          className="glyph-button glyph-round"
          aria-label={t(fight.guard.known === "range" ? "cut.fore.worst" : "cut.fore.justEnough")}
          data-testid="forecast-just"
          onClick={() => {
            noteGesture("forecastJust");
            pick.setKept(keptToSend(props.state.troops, best));
          }}
        >
          <LineIcon name="fit" />
        </button>
      )}
      {add !== null && (
        <button
          type="button"
          className="glyph-button glyph-round"
          aria-label={t("cut.fore.add")}
          data-testid="forecast-add"
          onClick={() => {
            noteGesture("forecastAdd");
            pick.setKept({ ...pick.kept, [add.troop]: pick.kept[add.troop] - add.count });
          }}
        >
          <LineIcon name="add" />
        </button>
      )}
      {fight.guard.known === "none" && props.onSpy !== undefined && (
        <button
          type="button"
          className="glyph-button glyph-round"
          aria-label={t("cut.fore.spy")}
          data-testid="forecast-spy"
          onClick={() => {
            noteGesture("forecastSpy");
            props.onSpy?.();
          }}
        >
          <LineIcon name="spy" />
        </button>
      )}
    </div>
  );
}

/**
 * La bulle (ancien jeu) : « si vous attrapez la bulle : +25 % », en icône et chiffre, et le verdict
 * qu'elle donnerait. La bulle s'attrape d'un geste d'adresse pendant le combat, sans hasard.
 */
function ForecastBubble(props: {
  readonly fight: Fight;
  readonly pick: PartyPick;
  readonly lang: Lang;
}) {
  const { fight, lang } = props;
  const verdict = bubbleVerdict(fight, props.pick.party);
  const gain = fillText(translate(lang, "cut.fore.percent"), { n: String(fight.bubble.percent) });
  return (
    <p className="forecast-bubble" data-testid="forecast-bubble">
      <span className="voice-only">{bubbleVoice(gain, verdict, lang)}</span>
      <span className="forecast-need" aria-hidden="true">
        <LineIcon name="strike" size={20} />
        <b>{gain}</b>
        <LineIcon name={FORECAST_ICONS[verdict]} size={20} />
      </span>
    </p>
  );
}

/** Ce qui manque, en chiffres : l'attaque qui manque, et la cellule fille à ajouter. */
function ForecastNeed({ missing, lang }: { readonly missing: Shortfall; readonly lang: Lang }) {
  const add = missing.add;
  return (
    <p className="forecast-missing" data-testid="forecast-missing">
      <span className="voice-only">{missingText(missing, lang)}</span>
      <span className="forecast-need" aria-hidden="true">
        <LineIcon name="attack" size={20} />
        <b>{signed(lang, -missing.need)}</b>
        {add !== null && (
          <>
            <b>{signed(lang, add.count)}</b>
            <TroopIcon id={add.troop} />
          </>
        )}
      </span>
    </p>
  );
}

/** Le verdict en icône, et sa marge signée quand elle se connaît ; un groupe vide a la sienne. */
function ForecastVerdict(props: {
  readonly verdict: Verdict | "empty";
  readonly margin: number | null;
  readonly lang: Lang;
}) {
  const icon = FORECAST_ICONS[props.verdict];
  return (
    <p className="forecast-verdict" aria-hidden="true" data-testid="forecast-verdict">
      <LineIcon name={icon} />
      {props.margin !== null && <b>{signed(props.lang, props.margin)}</b>}
    </p>
  );
}
