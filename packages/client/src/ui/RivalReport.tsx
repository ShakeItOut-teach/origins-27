import { marginSpan, MICRO, rivalStats, seasonDay, spyReveal } from "@o27/core";
import type { HumanIntel, PlayerState, RaidOffer, Rival } from "@o27/core";
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { ResourceId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { troopList } from "../game/cutText";
import { fillText, formatAmount, formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { Weakness } from "./Weakness";

interface Told {
  readonly lang: Lang;
  readonly level: number;
}

function Report({ lang, level, children }: Told & { readonly children: ReactNode }) {
  return (
    <div className="send-report" data-testid="rival-report" data-level={level}>
      <p className="sheet-kicker">{fillText(translate(lang, "spy.level"), { n: String(level) })}</p>
      {children}
      {level < BALANCE.rivals.spy.reveal.everything && (
        <p className="send-note">{translate(lang, "spy.better")}</p>
      )}
    </div>
  );
}

function Loot({ lang, of }: { readonly lang: Lang; readonly of: Record<ResourceId, number> }) {
  return (
    <p className="send-facts" data-testid="rival-loot">
      <span className="send-note">{translate(lang, "label.loot")}</span>
      {RESOURCE_IDS.map((id) => (
        <span key={id} className="send-fact is-gain">
          <ResourceIcon id={id} />
          {formatAmount(of[id], lang)}
        </span>
      ))}
    </p>
  );
}

export function RivalReport(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rival: Rival;
  readonly offer: RaidOffer;
  readonly level: number;
}) {
  const { state, lang, rival, offer, level } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const reveal = spyReveal(level);
  const full = rivalStats(rival, seasonDay(state, state.now));
  const span = reveal.troopsMargin === null ? null : marginSpan(full.attack, reveal.troopsMargin);
  return (
    <Report {...{ lang, level }}>
      {reveal.total && (
        <p className="send-note" data-testid="rival-total">
          {fillText(t("spy.total"), {
            n: formatAmount((full.sugar + full.bricks + full.proteins) * MICRO, lang),
          })}
        </p>
      )}
      {reveal.available && (
        <Loot
          lang={lang}
          of={{
            sugar: offer.sugar * MICRO,
            bricks: offer.bricks * MICRO,
            proteins: offer.proteins * MICRO,
          }}
        />
      )}
      {span !== null && (
        <>
          <p className="send-note" data-testid="rival-troops">
            {span.low === span.high
              ? fillText(t("spy.troopsExact"), { n: String(full.attack) })
              : fillText(t("spy.troops"), {
                  a: String(span.low),
                  b: String(span.high),
                })}
          </p>
          <Weakness kind={rival.kind} lang={lang} />
        </>
      )}
    </Report>
  );
}

export function HumanReport(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly intel: HumanIntel;
}) {
  const { state, lang, intel } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const reveal = spyReveal(intel.level);
  return (
    <Report lang={lang} level={intel.level}>
      {reveal.total && (
        <p className="send-note" data-testid="rival-total">
          {fillText(t("spy.total"), { n: formatAmount(intel.total, lang) })}
        </p>
      )}
      {reveal.available && <Loot lang={lang} of={intel} />}
      {reveal.power && (
        <p className="send-note" data-testid="rival-defense">
          {fillText(t("versus.defense"), { n: String(intel.defense) })}
        </p>
      )}
      {reveal.troopsMargin !== null && (
        <p className="send-note" data-testid="rival-troops">
          {intel.troops !== null
            ? troopList(lang, intel.troops)
            : fillText(t("spy.troops"), {
                a: String(intel.troopsLow),
                b: String(intel.troopsHigh),
              })}
        </p>
      )}
      {reveal.everything && (
        <p className="send-note" data-testid="rival-shield">
          {intel.shieldUntil > state.now
            ? fillText(t("versus.shieldUntil"), {
                t: formatAway(intel.shieldUntil - state.now, lang),
              })
            : t("versus.open")}
        </p>
      )}
    </Report>
  );
}
