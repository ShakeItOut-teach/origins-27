import {
  allianceLevel,
  allianceToday,
  allianceView,
  bannerList,
  benchOf,
  benchPoints,
  helpRequests,
  isOfficer,
  reinforcements,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { bannerLabel } from "../game/banner";
import type { AlliancePart as Part } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PartBanners, PartShop, PartTechs } from "./AllianceParts";
import { RelationMark } from "./RelationMark";
import { SheetFrame } from "./SheetFrame";

const RULES = BALANCE.alliance;

/** Les rubriques de l'alliance, rangées dans Plus (ADR 0062, ADR 0134). */
export type AlliancePart = Part;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La rubrique montrée : une à la fois, au lieu d'une fiche de près de cinq écrans. */
  readonly part: AlliancePart;
  readonly onClose: () => void;
  /** Les fils d'alliance (attaques et espionnages du banc), lus par l'écran principal. */
  readonly news?: ReactNode;
  /** Le chef de la bannière et les guerres. */
  readonly politics?: ReactNode;
  /** La discussion du banc. */
  readonly chat?: ReactNode;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
}

/**
 * L'alliance du joueur, rubrique par rubrique : les nouvelles du banc, l'entraide (sa bannière,
 * ce qu'il y apporte, le cadeau du jour), les technologies communes, la boutique, la politique
 * et les autres bannières, la discussion.
 */
export function AllianceSheet({
  state,
  lang,
  part,
  onClose,
  onOrder,
  news,
  politics,
  chat,
}: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const alliance = state.alliance;
  if (alliance === null || allianceView(state) === null) return null;
  return (
    <SheetFrame
      title={bannerLabel(lang, alliance.banner)}
      testId="alliance-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      {part === "news" && news}
      {part === "help" && (
        <>
          <p className="sheet-role">{t("alliance.text")}</p>
          <PartHelp state={state} lang={lang} onOrder={onOrder} />
        </>
      )}
      {part === "techs" && <PartTechs state={state} lang={lang} onOrder={onOrder} />}
      {part === "shop" && <PartShop state={state} lang={lang} onOrder={onOrder} />}
      {part === "politics" && (
        <>
          {politics}
          <PartBanners state={state} lang={lang} onOrder={onOrder} />
        </>
      )}
      {part === "chat" && chat}
    </SheetFrame>
  );
}

interface PartProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
}

/** L'entraide : la bannière en chiffres, le cadeau du jour, l'aide aux alliés, le banc. */
function PartHelp({ state, lang, onOrder }: PartProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const alliance = state.alliance;
  const view = allianceView(state);
  if (alliance === null || view === null) return null;
  const today = allianceToday(state);
  const officer = isOfficer(state);
  const requests = helpRequests(state);
  const mine = bannerList(state).find((row) => row.mine);
  const construction = state.construction;
  return (
    <>
      <dl className="alliance-stats" data-testid="alliance-stats">
        <div>
          <dt>{t("label.level")}</dt>
          <dd data-testid="alliance-level">{allianceLevel(view)}</dd>
        </div>
        <div>
          <dt>{t("label.members")}</dt>
          <dd>
            {mine?.members ?? 0}
            <small> {t("alliance.near").replace("{n}", String(mine?.near ?? 0))}</small>
          </dd>
        </div>
        <div>
          <dt>{t("label.yourRank")}</dt>
          <dd data-testid="alliance-rank">{officer ? t("label.officer") : t("label.member")}</dd>
        </div>
        <div>
          <dt>{t("label.contribution")}</dt>
          <dd data-testid="alliance-points">
            {alliance.points}
            {!officer && (
              <small> {t("alliance.ofPoints").replace("{n}", String(RULES.officerPoints))}</small>
            )}
          </dd>
        </div>
        <div>
          <dt>{t("label.credits")}</dt>
          <dd data-testid="alliance-credits">{alliance.credits}</dd>
        </div>
        <div>
          <dt>{t("label.reinforcements")}</dt>
          <dd data-testid="alliance-help">
            {t("alliance.plus").replace("{n}", String(reinforcements(state, state.now)))}
          </dd>
        </div>
      </dl>

      <div className="alliance-acts">
        <button
          type="button"
          className="button button-small"
          disabled={today.gift}
          data-testid="alliance-gift"
          onClick={() => {
            onOrder({ type: "claimGift" });
          }}
        >
          {today.gift ? t("state.giftClaimed") : t("action.claimGift")}
        </button>
        <button
          type="button"
          className="button button-small"
          disabled={requests === 0}
          data-testid="alliance-help-all"
          onClick={() => {
            onOrder({ type: "helpAllies" });
          }}
        >
          {requests === 0
            ? t("state.noHelp")
            : t("action.helpAll").replace("{n}", String(requests))}
        </button>
      </div>
      {/* Dans une alliance, la demande d'aide part toute seule : plus de bouton. */}
      {construction?.helped === true && (
        <p className="sheet-building" data-testid="alliance-auto-help">
          {t("alliance.autoHelp")}
        </p>
      )}

      {state.crowd !== undefined && (
        <section data-testid="alliance-bench">
          <h3 className="sheet-title">{t("bench.title")}</h3>
          {benchOf(state, alliance.banner).length === 0 ? (
            <p className="sheet-role">{t("bench.alone")}</p>
          ) : (
            <>
              <p className="sheet-role">
                {t("bench.text")
                  .replace("{n}", String(benchOf(state, alliance.banner).length))
                  .replace("{points}", String(benchPoints(state, alliance.banner)))}
              </p>
              <ol className="rank-list" data-testid="bench-list">
                {benchOf(state, alliance.banner).map((mate) => (
                  <li key={mate.slot} className="rank-row">
                    <span>{t("label.tierShort").replace("{n}", String(mate.tier))}</span>
                    <span className="rank-name">
                      <RelationMark relation="ally" lang={lang} />
                      {mate.name}
                      <span className="human-tag">{t("label.human")}</span>
                    </span>
                    <span className="rank-score">
                      {t("bench.given").replace("{n}", String(mate.given))}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </>
  );
}
