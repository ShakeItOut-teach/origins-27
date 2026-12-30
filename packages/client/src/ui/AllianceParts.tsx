import { bannerList, bannerRelation, shopRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_SHOP_IDS, BALANCE } from "@o27/data";
import type { AllianceShopId, Order, TextKey } from "@o27/data";
import { DISCORD_URL } from "../game/config";
import { formatEnergy } from "../game/energyText";
import { formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { bannerLabel } from "../game/banner";
import { RelationMark } from "./RelationMark";

const RULES = BALANCE.alliance;

function shopLabel(lang: Lang, item: AllianceShopId): string {
  const text = translate(lang, `alliance.shop.${item}`);
  switch (item) {
    case "energy":
      return text.replace("{n}", formatEnergy(RULES.shop.energy.amount, lang));
    case "ration":
      return text.replace("{n}", String(RULES.shop.ration.proteins));
    case "shield":
      return text.replace("{n}", String(RULES.shop.shield.hours));
    case "instant":
      return text;
  }
}

interface PartProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
}

/** La boutique d'alliance : ce que les crédits achètent. */
export function PartShop({ state, lang, onOrder }: PartProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const alliance = state.alliance;
  if (alliance === null) return null;
  return (
    <>
      <p className="sheet-role">{t("alliance.shopText")}</p>
      <div className="shop" data-testid="alliance-shop">
        {ALLIANCE_SHOP_IDS.map((item) => {
          const price = RULES.shop[item].price;
          const refusal = shopRefusal(state, item);
          return (
            <button
              key={item}
              type="button"
              className="shop-item"
              disabled={refusal !== null}
              data-testid={`shop-${item}`}
              onClick={() => {
                onOrder({ type: "buyAlliance", item });
              }}
            >
              <span>{shopLabel(lang, item)}</span>
              <strong className={refusal === "noCredits" ? "is-missing" : undefined}>
                {price}
              </strong>
              {refusal === "noCredits" && (
                <small className="is-missing">
                  {t("missing.title")} {price - alliance.credits}
                </small>
              )}
              {refusal === "noConstruction" && <small>{t("stock.constructionIdle")}</small>}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Les six bannières : on peut changer, gratuitement les premiers jours. */
export function PartBanners({ state, lang, onOrder }: PartProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const alliance = state.alliance;
  if (alliance === null) return null;
  const free = alliance.freeUntil - state.now;
  const banners = bannerList(state);
  return (
    <>
      <h3 className="sheet-title">{t("label.banners")}</h3>
      <p className="sheet-role" data-testid="alliance-switch">
        {free > 0
          ? t("alliance.free").replace("{t}", formatCountdown(free, lang))
          : t("alliance.switchCost")}
      </p>
      <ul className="banner-list" data-testid="banner-list">
        {banners.map((row) => (
          <li
            key={row.banner}
            className={`banner-row${row.mine ? " is-mine" : ""}`}
            data-testid={`banner-${row.banner}`}
          >
            <span className="banner-name">
              <strong>
                <RelationMark relation={bannerRelation(state, row.banner)} lang={lang} />
                {bannerLabel(lang, row.banner)}
              </strong>
              <small>
                {t(row.humans > 0 ? "alliance.bannerLineHumans" : "alliance.bannerLine")
                  .replace("{level}", String(row.level))
                  .replace("{members}", String(row.members))
                  .replace("{near}", String(row.near))
                  .replace("{humans}", String(row.humans))}
              </small>
            </span>
            {row.mine ? (
              <span className="badge">{t("label.yours")}</span>
            ) : (
              <button
                type="button"
                className="button button-small button-quiet"
                data-testid={`join-${row.banner}`}
                onClick={() => {
                  onOrder({ type: "joinAlliance", banner: row.banner });
                }}
              >
                {t("action.join")}
              </button>
            )}
          </li>
        ))}
      </ul>
      <a
        className="button button-quiet"
        href={DISCORD_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="alliance-discord"
      >
        {t("gazette.discord")}
      </a>
    </>
  );
}
