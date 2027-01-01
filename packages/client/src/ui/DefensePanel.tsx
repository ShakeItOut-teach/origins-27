import { defensePower, isNewcomer, protectedUntil, raidsBackAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { fillText, formatAway, formatDuration, formatHours, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les attaques d'autres humains en route vers le joueur, lues dans le fil. */
  readonly incoming?: ReactNode;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  readonly children?: ReactNode;
}

const LATE = 23;

const draftOf = (hour: number, kept: number | null): "" | undefined =>
  hour === (kept ?? LATE) ? undefined : "";

const nightHint = (kept: number | null): TextKey =>
  kept === null ? "label.nightNone" : "label.nightHint";

/**
 * Se défendre : sa défense, les attaques en route, le bouclier, le mode absent et l'heure de la
 * nuit.
 */
export function DefensePanel({ state, lang, onOrder, incoming, children }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const raidBack = raidsBackAt(state);
  const shieldLeft = protectedUntil(state, state.now) - state.now;
  // L'heure de la nuit est gardée en temps universel ; le joueur la choisit à son heure locale.
  const zone = new Date(state.now).getTimezoneOffset();
  const localHour =
    state.nightStart === null
      ? null
      : Math.floor(((((state.nightStart - zone) % 1440) + 1440) % 1440) / 60);
  const [hour, setHour] = useState<number>(localHour ?? LATE);
  const nightRest = state.nightReadyAt - state.now;
  const awayRest = state.awayReadyAt - state.now;
  const nightLength = formatHours(BALANCE.rivals.night.hours, t("unit.hours"));

  return (
    <div className="defense" data-testid="defense">
      <p className="defense-figure">
        <span>{t("label.yourDefense")}</span> <strong>{defensePower(state)}</strong>
      </p>
      {incoming}
      {children}
      <p
        className={shieldLeft > 0 || isNewcomer(state) ? "is-safe" : "is-exposed"}
        data-testid="shield"
      >
        {isNewcomer(state)
          ? t("label.newcomer")
          : shieldLeft > 0
            ? t("label.shield").replace("{t}", formatAway(shieldLeft, lang))
            : t("label.nextRaid")}
      </p>
      {awayRest > 0 ? (
        shieldLeft <= 0 && (
          <p className="away-hint" data-testid="away-rest">
            {t("label.awayResting").replace("{t}", formatAway(awayRest, lang))}
          </p>
        )
      ) : (
        <>
          <button
            type="button"
            className="button button-quiet"
            disabled={raidBack !== null}
            data-testid="away"
            onClick={() => {
              onOrder({ type: "goAway" });
            }}
          >
            {t("action.away")}
          </button>
          <p className="away-hint" data-testid="away-hint">
            {raidBack === null
              ? t("label.awayHint")
              : raidBack > state.now
                ? fillText(t("label.awayBusy"), { t: formatDuration(raidBack - state.now, lang) })
                : t("versus.waiting")}
          </p>
        </>
      )}
      <div
        className="night"
        data-testid="night"
        data-draft={nightRest > 0 ? undefined : draftOf(hour, localHour)}
      >
        <label htmlFor="night-hour">{t("label.night").replace("{t}", nightLength)}</label>
        {nightRest > 0 && localHour !== null ? (
          <strong data-testid="night-hour">
            {t("label.hourOf").replace("{n}", String(localHour))}
          </strong>
        ) : (
          <>
            <select
              id="night-hour"
              value={hour}
              onChange={(event) => {
                setHour(Number(event.target.value));
              }}
            >
              {Array.from({ length: 24 }, (_, value) => (
                <option key={value} value={value}>
                  {t("label.hourOf").replace("{n}", String(value))}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="button button-quiet"
              data-testid="night-set"
              onClick={() => {
                onOrder({
                  type: "setNight",
                  minute: (((hour * 60 + zone) % 1440) + 1440) % 1440,
                });
              }}
            >
              {t("action.setNight")}
            </button>
          </>
        )}
        <p className="away-hint">
          {nightRest > 0
            ? t("label.nightResting").replace("{t}", formatAway(nightRest, lang))
            : t(nightHint(localHour)).replace("{t}", nightLength)}
        </p>
      </div>
    </div>
  );
}
