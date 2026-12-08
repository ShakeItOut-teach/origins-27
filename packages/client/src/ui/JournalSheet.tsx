import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { foeReports, groupHarvests, inTab } from "../game/journal";
import type { JournalEntry, JournalTab } from "../game/journal";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { JournalRow, ReportGains } from "./JournalRow";
import type { RowActions } from "./JournalRow";
import { SheetFrame } from "./SheetFrame";
import "./Journal.css";

const TABS: readonly JournalTab[] = ["all", "fights", "harvests"];

interface Props extends Omit<RowActions, "onFoe"> {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Le journal : attaques envoyées et subies, chasses, récoltes, du plus récent au plus ancien. */
export function JournalSheet({ state, lang, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [tab, setTab] = useState<JournalTab>("all");
  // QV-05 : les rapports d'un seul rival, quand le joueur a touché son nom.
  const [foe, setFoe] = useState<string | null>(null);
  const reports = foe === null ? state.reports : foeReports(state.reports, foe);
  const entries = groupHarvests(reports.filter((report) => inTab(tab, report)));
  const onFoe = (id: string): void => {
    setFoe(id);
    noteGesture("reportsFoe");
  };
  return (
    <SheetFrame
      title={t("label.reports")}
      testId="journal-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="sheet-role">{t("reports.text")}</p>
      <div className="rank-tabs" role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`rank-tab${tab === id ? " is-on" : ""}`}
            data-testid={`journal-tab-${id}`}
            onClick={() => {
              setTab(id);
            }}
          >
            {t(`reports.${id}`)}
          </button>
        ))}
      </div>
      {foe !== null && (
        <div className="journal-foe" data-testid="journal-foe-bar">
          <strong>{rivalName(state, foe) || t("reports.someone")}</strong>
          <button
            type="button"
            className="link-button"
            data-testid="journal-foe-all"
            onClick={() => {
              setFoe(null);
            }}
          >
            {t("reports.foeAll")}
          </button>
        </div>
      )}
      {entries.length === 0 && (
        <p className="sheet-building" data-testid="journal-none">
          {t("reports.none")}
        </p>
      )}
      <ol className="journal" data-testid="journal-list">
        {entries.map((entry, index) => {
          const first = entry.kind === "one" ? entry.report : entry.reports[0];
          const key = `${String(first?.at)}-${first?.kind ?? ""}-${String(index)}`;
          return entry.kind === "one" ? (
            <JournalRow
              key={key}
              state={state}
              lang={lang}
              report={entry.report}
              {...actions}
              {...(foe === null ? { onFoe } : {})}
            />
          ) : (
            <HarvestGroup key={key} state={state} lang={lang} group={entry} {...actions} />
          );
        })}
      </ol>
    </SheetFrame>
  );
}

interface GroupProps extends Omit<RowActions, "onFoe"> {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly group: Extract<JournalEntry, { kind: "harvests" }>;
}

/** Les récoltes rentrées à la suite, sur une ligne qui fait les comptes (QV-04) ; elle se déplie. */
function HarvestGroup({ state, lang, group, ...actions }: GroupProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const [open, setOpen] = useState(false);
  const latest = group.reports[0]?.at ?? state.now;
  const total: Report = {
    at: latest,
    kind: "harvest",
    won: true,
    who: "",
    sugar: group.sugar,
    bricks: group.bricks,
    proteins: group.proteins,
    lost: group.lost,
    troops: 0,
  };
  return (
    <li className="journal-row is-harvest is-won journal-group" data-testid="journal-group">
      <div className="journal-head">
        <strong>{t("reports.harvestGroup").replace("{n}", String(group.reports.length))}</strong>
        <span className="journal-time">
          {t("reports.ago").replace("{t}", formatAway(state.now - latest, lang))}
        </span>
      </div>
      <ReportGains report={total} lang={lang} />
      <button
        type="button"
        className="link-button"
        aria-expanded={open}
        data-testid="journal-group-open"
        onClick={() => {
          if (!open) noteGesture("harvestGroupOpen");
          setOpen(!open);
        }}
      >
        <span aria-hidden="true">{open ? "▴" : "▾"}</span> {t("reports.harvests")}
      </button>
      {open && (
        <ol className="journal">
          {group.reports.map((report, index) => (
            <JournalRow
              key={`${String(report.at)}-${String(index)}`}
              state={state}
              lang={lang}
              report={report}
              {...actions}
            />
          ))}
        </ol>
      )}
    </li>
  );
}
