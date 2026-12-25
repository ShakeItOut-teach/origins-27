import { allianceToday, allianceView, benchOf, benchPoints, helpRequests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import type { Order, TextKey } from "@o27/data";
import { allianceLegend } from "../game/allianceFacts";
import { bannerLabel } from "../game/banner";
import { pillButton } from "../game/buttonKind";
import type { AlliancePart as Part } from "../game/tabs";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { AllianceFacts } from "./AllianceFacts";
import { PartBanners, PartShop } from "./AllianceParts";
import { AllianceTechs } from "./AllianceTechs";
import { PoliticsPanel } from "./PoliticsPanel";
import { RelationMark } from "./RelationMark";
import { ScreenLegend } from "./ScreenLegend";
import { SheetFrame } from "./SheetFrame";
import { WaitBadge } from "./WaitBadge";

export type AlliancePart = Part;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La rubrique montrée : une à la fois, au lieu d'une fiche de près de cinq écrans. */
  readonly part: AlliancePart;
  readonly onClose: () => void;
  /** Les fils d'alliance (attaques et espionnages du banc), lus par l'écran principal. */
  readonly news?: ReactNode;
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
export function AllianceSheet({ state, lang, part, onClose, onOrder, news, chat }: Props) {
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
      {part === "techs" && <AllianceTechs state={state} lang={lang} onOrder={onOrder} />}
      {part === "shop" && <PartShop state={state} lang={lang} onOrder={onOrder} />}
      {part === "politics" && (
        <>
          <PoliticsPanel state={state} lang={lang} onOrder={onOrder} />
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
  const requests = helpRequests(state);
  const construction = state.construction;
  return (
    <>
      <AllianceFacts state={state} lang={lang} />
      <ScreenLegend
        lang={lang}
        gesture="legendAlliance"
        entries={() => allianceLegend(state, lang)}
        testId="alliance-legend"
      />

      <div className="alliance-acts">
        <button
          type="button"
          {...pillButton("main", "small")}
          disabled={today.gift}
          data-testid="alliance-gift"
          onClick={() => {
            onOrder({ type: "claimGift" });
          }}
        >
          {today.gift ? t("state.giftClaimed") : t("action.claimGift")}
          <WaitBadge
            waiting={{ count: today.gift ? 0 : 1, tone: "reward" }}
            on="button"
            testId="alliance-gift-dot"
          />
        </button>
        <button
          type="button"
          {...pillButton("quiet", "small")}
          disabled={requests === 0}
          data-testid="alliance-help-all"
          onClick={() => {
            onOrder({ type: "helpAllies" });
          }}
        >
          {requests === 0
            ? t("state.noHelp")
            : fillText(t("action.helpAll"), { n: String(requests) })}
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
                {fillText(t("bench.text"), {
                  n: String(benchOf(state, alliance.banner).length),
                  points: String(benchPoints(state, alliance.banner)),
                })}
              </p>
              <ol className="rank-list" data-testid="bench-list">
                {benchOf(state, alliance.banner).map((mate) => (
                  <li key={mate.slot} className="rank-row">
                    <span>{fillText(t("label.tierShort"), { n: String(mate.tier) })}</span>
                    <span className="rank-name">
                      <RelationMark relation="ally" lang={lang} />
                      {mate.name}
                      <span className="human-tag">{t("label.human")}</span>
                    </span>
                    <span className="rank-score">
                      {fillText(t("bench.given"), { n: String(mate.given) })}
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
