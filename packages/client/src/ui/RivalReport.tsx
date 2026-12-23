import { spyReveal } from "@o27/core";
import type { HumanIntel, PlayerState } from "@o27/core";
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { troopList } from "../game/cutText";
import { fillText, formatAmount, formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

export function HumanReport({
  state,
  lang,
  intel,
}: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly intel: HumanIntel;
}) {
  const t = (key: TextKey): string => translate(lang, key);
  const reveal = spyReveal(intel.level);
  return (
    <div className="spy-report" data-testid="rival-report" data-level={intel.level}>
      <p className="sheet-kicker">{fillText(t("spy.level"), { n: String(intel.level) })}</p>
      {reveal.total && (
        <p className="sheet-role" data-testid="rival-total">
          {fillText(t("spy.total"), { n: formatAmount(intel.total, lang) })}
        </p>
      )}
      {reveal.available && (
        <p className="costs" data-testid="rival-loot">
          <span className="cost">{t("label.loot")}</span>
          {RESOURCE_IDS.map((id) => (
            <span key={id} className="cost cost-gain">
              <ResourceIcon id={id} />
              {formatAmount(intel[id], lang)}
            </span>
          ))}
        </p>
      )}
      {reveal.power && (
        <p className="sheet-role" data-testid="rival-defense">
          {fillText(t("versus.defense"), { n: String(intel.defense) })}
        </p>
      )}
      {reveal.troopsMargin !== null && (
        <p className="sheet-role" data-testid="rival-troops">
          {intel.troops !== null
            ? troopList(lang, intel.troops)
            : fillText(t("spy.troops"), {
                a: String(intel.troopsLow),
                b: String(intel.troopsHigh),
              })}
        </p>
      )}
      {reveal.everything && (
        <p className="sheet-role" data-testid="rival-shield">
          {intel.shieldUntil > state.now
            ? fillText(t("versus.shieldUntil"), {
                t: formatAway(intel.shieldUntil - state.now, lang),
              })
            : t("versus.open")}
        </p>
      )}
      {intel.level < BALANCE.rivals.spy.reveal.everything && (
        <p className="account-note">{t("spy.better")}</p>
      )}
    </div>
  );
}
