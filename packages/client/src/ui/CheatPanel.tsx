import type { CheatJudgment, CheatViewRead } from "@o27/data";
import { useRef, useState } from "react";
import type { CheatOutcome } from "../game/cheat";
import { betweenFriends, canJudge, cheatLoot, reportKind } from "../game/cheat-judge";
import { cheatDate, cheatFacts, cheatName, cheatRole, cheatText } from "../game/cheat-text";
import { guardScreenText } from "../game/guardText";
import type { GuardKey } from "../game/guardText";
import type { Lang } from "../game/text";
import { CheatJudge } from "./CheatJudge";
import { CheatSanctions } from "./CheatSanctions";
import "./CheatPanel.css";

interface Props {
  readonly view: CheatViewRead;
  readonly lang: Lang;
  /** « Pas de triche » : écarte le signalement ; vrai si le serveur a répondu. */
  readonly onDismiss: (id: number) => Promise<boolean>;
  /** « Triche » : juge le signalement compte par compte (R-142d2). */
  readonly onJudge: (judgment: CheatJudgment) => Promise<CheatOutcome>;
}

/**
 * L'onglet « Triche », pour un gardien (tâche R-142c2 ; spécification R-142, partie 6) : les
 * signalements à regarder, compte par compte, « Pas de triche » pour en écarter un, « Triche » pour
 * le juger (R-142d2), puis les sanctions et les mesures de la saison. Ni adresse
 * ni e-mail : le serveur n'envoie que le nom, la place, le palier et les pillages. Une panne se
 * dit sur la carte touchée, qui reste ; une carte écartée part, et le focus reste dans l'onglet.
 */
export function CheatPanel({ view, lang, onDismiss, onJudge }: Props) {
  const t = (key: GuardKey): string => guardScreenText(lang, key);
  const [busy, setBusy] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const dismiss = (id: number): void => {
    setBusy(id);
    setFailed(null);
    void onDismiss(id).then((done) => {
      setBusy(null);
      if (done) root.current?.focus();
      else setFailed(id);
    });
  };

  return (
    <div className="cheat" data-testid="cheat" ref={root} tabIndex={-1}>
      <p className="account-note">{t("cheat.intro")}</p>
      {view.signalements.length === 0 && (
        <p className="sheet-role" data-testid="cheat-empty">
          {t("cheat.empty")}
        </p>
      )}
      {view.signalements.map((report) => (
        <section
          key={report.id}
          className="cheat-report"
          aria-labelledby={`cheat-report-${String(report.id)}`}
          data-testid="cheat-report"
        >
          <h3 className="sheet-title" id={`cheat-report-${String(report.id)}`}>
            {t(reportKind(report))}
          </h3>
          <p className="account-note">{cheatDate(report.creeLe, lang)}</p>
          <ul className="cheat-accounts">
            {report.comptes.map((account, index) => (
              <li key={index}>
                <span>
                  <strong>{cheatName(account, lang)}</strong>
                  <small>{cheatFacts(account, lang, !betweenFriends(report))}</small>
                  {cheatLoot(account, lang) !== null && <small>{cheatLoot(account, lang)}</small>}
                </span>
                {account.role !== null && (
                  <span className={`cheat-role cheat-role-${account.role}`}>
                    {cheatRole(account, lang)}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {failed === report.id && (
            <p className="account-error" role="alert" data-testid="cheat-failed">
              {t("cheat.failed")}
            </p>
          )}
          <button
            type="button"
            className="button button-quiet button-small"
            disabled={busy !== null}
            data-testid="cheat-dismiss"
            onClick={() => {
              dismiss(report.id);
            }}
          >
            {t("cheat.dismiss")}
          </button>
          {canJudge(report) && (
            <CheatJudge
              report={report}
              lang={lang}
              disabled={busy !== null}
              onJudge={async (judgment) => {
                // Pendant « Triche », « Pas de triche » s'éteint sur toute la liste.
                setBusy(report.id);
                const outcome = await onJudge(judgment);
                setBusy(null);
                if (outcome === "done") root.current?.focus();
                return outcome;
              }}
            />
          )}
        </section>
      ))}
      <CheatSanctions sanctions={view.sanctions} measures={view.mesures} lang={lang} />
      <p className="account-note" data-testid="cheat-marks">
        {cheatText("cheat.marks", view.marquesDuJour, lang)}
      </p>
    </div>
  );
}
