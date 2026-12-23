import { nearRivals, raidOffer, sortieAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useState } from "react";
import { outOfReach } from "../game/blocked";
import { guardText } from "../game/cutText";
import { rivalFight } from "../game/targetForecast";
import { backTime } from "../game/sortieText";
import { formatAway, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { PageHead } from "./PageHead";
import { RelationMark } from "./RelationMark";
import { RivalGuard } from "./RivalGuard";
import { RivalVignette } from "./RivalVignette";
import { RivalSheet } from "./RivalSheet";
import { relationOf } from "../game/rivalView";
import "./RivalsView.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
}

/** Les rivaux : six voisins à espionner et à attaquer. Sa propre défense a sa rubrique (ADR 0062). */
export function RivalsView({ state, lang, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [selected, setSelected] = useState<string | null>(null);
  const rivals = nearRivals(state);
  const open = rivals.find((rival) => rival.id === selected) ?? null;

  return (
    <section className="rivals" data-testid="rivals">
      <PageHead title={t("view.rivals")} />
      <ul className="rival-list">
        {rivals.map((rival) => {
          const offer = raidOffer(state, rival, state.now);
          const spiedFor = (state.spiedUntil[rival.id] ?? 0) - state.now;
          const closedFor = (state.placeReadyAt[rival.id] ?? 0) - state.now;
          const mine = sortieAt(state, "raid", rival.id);
          const guard = rivalFight(state, rival).guard;
          const shown = guard.known === "none" ? t("label.guardUnknown") : guardText(guard, lang);
          return (
            <li key={rival.id}>
              <button
                type="button"
                // Un rival hors d'atteinte (`is-out`, un allié, une espèce trop jeune…) : aucun tuto ne le montre.
                className={`rival${closedFor > 0 ? " is-closed" : ""}${mine !== null ? " is-target" : ""}${outOfReach(state, rival) ? " is-out" : ""}`}
                data-testid={`rival-${rival.id}`}
                onClick={() => {
                  setSelected(rival.id);
                }}
              >
                <span className="rival-portrait">
                  <RivalVignette hue={rival.hue} seed={rival.id} />
                  <RelationMark relation={relationOf(state, rival.id)} lang={lang} />
                </span>
                <span className="rival-name">
                  <span className="rival-name-text">{rival.name}</span>
                  {rival.human && (
                    <span className="human-tag" data-testid="human-tag">
                      {t("label.human")}
                    </span>
                  )}
                </span>
                <RivalGuard human={rival.human} value={shown} lang={lang} />
                <span className="rival-state">
                  {mine !== null
                    ? backTime(mine.returnsAt, state.now, lang)
                    : closedFor > 0
                      ? `${t("state.rivalClosed")} ${formatAway(closedFor, lang)}`
                      : spiedFor > 0
                        ? `${t("state.spied")} ${formatAway(spiedFor, lang)}`
                        : formatDuration(offer.durationMs, lang)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {open !== null && (
        <RivalSheet
          state={state}
          rival={open}
          lang={lang}
          onClose={() => {
            setSelected(null);
          }}
          onOrder={onOrder}
        />
      )}
    </section>
  );
}
