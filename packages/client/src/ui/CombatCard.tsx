import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { combatLoot } from "../game/combatQueue";
import type { CombatReport } from "../game/combatQueue";
import { essenceTitle } from "../game/essenceReport";
import { reportTitle } from "../game/reportText";
import { formatCount, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { EssenceLines } from "./EssenceLines";
import { ResourceIcon } from "./icons";
import "./CombatCard.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: CombatReport;
  /** Accélérateurs gagnés contre un nouvel ennemi, déjà passés par leur palier. */
  readonly boosts: number;
  /** Quelque chose suit : « Suivant » ; sinon « Fermer ». */
  readonly more: boolean;
  /** Ouvre la fiche entière du combat ; absent si le rapport n'a pas son détail. */
  readonly onDetail: (() => void) | null;
  readonly onNext: () => void;
}

/**
 * La carte courte d'un combat, qui s'ouvre d'elle-même (demande du propriétaire du 11/12/2026) :
 * l'issue et qui était en face, les cellules perdues, le butin pris ou pillé.
 */
export function CombatCard({ state, lang, report, boosts, more, onDetail, onNext }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const won = report.won;
  const loot = combatLoot(report, state.tier);
  const next = more ? t("combat.next") : t("action.close");
  return (
    <Dialog
      veilClassName="veil"
      className="note combat-card"
      testId="combat-card"
      close={{ label: next, onClose: onNext }}
    >
      {(titleId) => (
        <>
          <p className="combat-card-label">{t("combat.label")}</p>
          <h2
            id={titleId}
            className={`combat-card-outcome ${won ? "is-won" : "is-lost"}`}
            data-testid="combat-card-outcome"
          >
            {won ? t("battle.won") : t("battle.lost")}
          </h2>
          <p className="combat-card-foe" data-testid="combat-card-title">
            {reportTitle(lang, state, report)}
          </p>
          <dl className="combat-card-lines">
            <div className="combat-card-line" data-testid="combat-card-losses">
              <dt>{t("combat.losses")}</dt>
              <dd>{formatCount(report.troops, lang)}</dd>
            </div>
          </dl>
          {loot.length > 0 && (
            <h3 className="combat-card-head">
              {loot[0]?.sign === "plus" ? t("combat.loot") : t("combat.pillaged")}
            </h3>
          )}
          {loot.length > 0 && (
            <dl className="combat-card-lines">
              {loot.map(({ id, amount, sign }) => (
                <div key={id} className="combat-card-line" data-testid={`combat-card-loot-${id}`}>
                  <dt>
                    <ResourceIcon id={id} />
                    {t(`resource.${id}`)}
                  </dt>
                  <dd className={sign === "plus" ? "is-gain" : "is-loss"}>
                    {formatSigned(sign === "plus" ? amount : -amount, lang)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {report.essences !== undefined && (
            <>
              <h3 className="combat-card-head" data-testid="combat-card-essences">
                {essenceTitle(lang, report.essences)}
              </h3>
              <EssenceLines lang={lang} gain={report.essences} />
            </>
          )}
          {boosts > 0 && (
            <p className="combat-card-boosts" data-testid="combat-card-boosts">
              {t("raid.newFoe").replace("{n}", String(boosts))}
            </p>
          )}
          <div className="combat-card-actions">
            {onDetail !== null && (
              <button
                type="button"
                className="button button-quiet"
                data-testid="combat-card-detail"
                onClick={onDetail}
              >
                {t("combat.detail")}
              </button>
            )}
            <button
              type="button"
              className="button"
              data-testid="combat-card-next"
              onClick={onNext}
            >
              {next}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
