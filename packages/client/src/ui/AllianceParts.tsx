import {
  orderNeeds,
  allianceToday,
  allianceView,
  bannerList,
  bannerRelation,
  donationCost,
  donationPoints,
  donationsPerDay,
  isOfficer,
  shopRefusal,
  techLevel,
  techThreshold,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_BRANCHES, ALLIANCE_SHOP_IDS, ALLIANCE_TECH_IDS, BALANCE } from "@o27/data";
import type { AllianceShopId, AllianceTechId, Order, TextKey } from "@o27/data";
import { DISCORD_URL } from "../game/config";
import { countOf, formatAmount, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { bannerLabel } from "../game/banner";
import { ResourceIcon } from "./icons";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { RelationMark } from "./RelationMark";

const RULES = BALANCE.alliance;

/** Ce qu'une technologie apporte à ce niveau : « Défense +6 % ». */
function techEffect(lang: Lang, tech: AllianceTechId, level: number): string {
  const data = RULES.techs[tech];
  const percent = data.percentPerLevel * level;
  const first = data.stats[0];
  const name =
    first === undefined
      ? translate(lang, "stat.reinforcements")
      : data.stats.length > 1
        ? translate(lang, "stat.production")
        : translate(lang, `stat.${first}`);
  return translate(lang, percent > 0 ? "alliance.techUp" : "alliance.techDown")
    .replace("{stat}", name)
    .replace("{n}", String(Math.abs(percent)));
}

/** Ce qu'une technologie apporte, et ce qu'elle apportera au niveau suivant. */
function techLine(lang: Lang, tech: AllianceTechId, level: number, maxed: boolean): string {
  if (level === 0) return techEffect(lang, tech, 1);
  if (maxed) return techEffect(lang, tech, level);
  return translate(lang, "alliance.techNext")
    .replace("{now}", techEffect(lang, tech, level))
    .replace("{next}", techEffect(lang, tech, level + 1));
}

function shopLabel(lang: Lang, item: AllianceShopId): string {
  const text = translate(lang, `alliance.shop.${item}`);
  switch (item) {
    case "energy":
      return text.replace("{n}", String(RULES.shop.energy.amount));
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

/** Les technologies communes : on y verse du sucre et des briques. */
export function PartTechs({ state, lang, onOrder }: PartProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const view = allianceView(state);
  if (view === null) return null;
  const today = allianceToday(state);
  const officer = isOfficer(state);
  const cost = donationCost();
  const poor = state.resources.sugar < cost.sugar || state.resources.bricks < cost.bricks;
  const most = donationsPerDay(state);
  const spent = today.donations >= most;
  const count = t("alliance.techToday")
    .replace("{done}", String(today.donations))
    .replace("{max}", String(most));
  return (
    <>
      <p className="sheet-role" data-testid="alliance-donations">
        {t("alliance.techText")
          .replace("{n}", String(RULES.donation.points))
          .replace(
            "{m}",
            String(Math.floor((RULES.donation.points * RULES.donation.recommendedPercent) / 100)),
          )}{" "}
        {count}
      </p>
      {officer && <p className="sheet-role">{t("alliance.officerText")}</p>}
      <div className="costs">
        <span className={`cost${state.resources.sugar < cost.sugar ? " is-missing" : ""}`}>
          <ResourceIcon id="sugar" />
          {formatAmount(cost.sugar, lang)}
        </span>
        <span className={`cost${state.resources.bricks < cost.bricks ? " is-missing" : ""}`}>
          <ResourceIcon id="bricks" />
          {formatAmount(cost.bricks, lang)}
        </span>
      </div>
      {ALLIANCE_BRANCHES.map((branch) => (
        <section key={branch} className="branch">
          <h3>{t(`alliance.branch.${branch}`)}</h3>
          {ALLIANCE_TECH_IDS.filter((id) => RULES.techs[id].branch === branch).map((id) => {
            const points = view.tech[id];
            const level = techLevel(points);
            const maxed = level >= RULES.tech.maxLevel;
            const from = techThreshold(level);
            const need = techThreshold(level + 1) - from;
            const recommended = view.recommended === id;
            return (
              <div
                key={id}
                className={`tech-row${recommended ? " is-recommended" : ""}`}
                data-testid={`tech-${id}`}
                data-level={level}
              >
                <div className="tech-head">
                  <strong>{t(`alliance.tech.${id}.name`)}</strong>
                  <span className="tech-level">
                    {t("alliance.techLevel")
                      .replace("{n}", String(level))
                      .replace("{max}", String(RULES.tech.maxLevel))}
                  </span>
                </div>
                <p className="tech-effect">
                  {techLine(lang, id, level, maxed)}
                  {recommended && <span className="badge">{t("label.recommended")}</span>}
                </p>
                {!maxed && (
                  <div className="tech-act">
                    <span className="tech-bar" aria-hidden="true">
                      <i
                        style={{
                          width: `${String(Math.round(((points - from) / need) * 100))}%`,
                        }}
                      />
                    </span>
                    <span className="tech-points">{countOf(lang, points - from, need)}</span>
                    {officer && !recommended && (
                      <button
                        type="button"
                        className="button button-small button-quiet"
                        data-testid={`recommend-${id}`}
                        onClick={() => {
                          onOrder({ type: "recommend", tech: id });
                        }}
                      >
                        {t("action.recommend")}
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-small"
                      disabled={poor || spent}
                      data-testid={`donate-${id}`}
                      onClick={() => {
                        onOrder({ type: "donate", tech: id });
                      }}
                    >
                      {t("action.donate").replace("{n}", String(donationPoints(state, id)))}
                    </button>
                  </div>
                )}
                {!maxed &&
                  (spent ? (
                    <p className="missing-hint">{count}</p>
                  ) : (
                    <MissingHint state={state} cost={cost} lang={lang} brief />
                  ))}
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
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
  // Changer de bannière se fait aux Jonctions, l'ambassade : sans elles, le refus les nomme.
  const needs = orderNeeds(state, "joinAlliance");
  return (
    <>
      <h3 className="sheet-title">{t("label.banners")}</h3>
      <p className="sheet-role" data-testid="alliance-switch">
        {free > 0
          ? t("alliance.free").replace("{t}", formatCountdown(free, lang))
          : t("alliance.switchCost")}
      </p>
      <MissingBuildings lang={lang} missing={needs} />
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
                disabled={needs.length > 0}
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
