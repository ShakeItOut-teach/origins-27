import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { foeReports, groupHarvests, inTab } from "../game/journal";
import type { JournalEntry, JournalTab } from "../game/journal";
import type { BattleReport } from "../game/reportText";
import { readReportsSeen } from "../game/reports-seen";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { JournalRow, ReportGains } from "./JournalRow";
import { SheetFrame } from "./SheetFrame";
import type { StoryActions } from "./StoryNext";
import { StoryReader } from "./StoryReader";
import "./Journal.css";

const TABS: readonly JournalTab[] = ["all", "fights", "harvests"];

interface Props extends Omit<StoryActions, "onFoe"> {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** L'instant du dernier rapport vu, avant cette visite : ce qui est plus récent est « nouveau ». */
function seenBefore(): number {
  return typeof window === "undefined" ? 0 : readReportsSeen(window.localStorage);
}

/**
 * Les Récits (ADR 0144) : attaques envoyées et subies, chasses, récoltes, du plus récent au plus
 * ancien. Un combat se touche, et son récit s'ouvre en quatre images.
 */
export function JournalSheet({ state, lang, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [tab, setTab] = useState<JournalTab>("all");
  // QV-05 : les rapports d'un seul rival, quand le joueur a touché son nom.
  const [foe, setFoe] = useState<string | null>(null);
  const [open, setOpen] = useState<BattleReport | null>(null);
  // Lu une fois, à l'arrivée : la page marque tout comme lu en s'affichant (reports-seen).
  const [seen] = useState(seenBefore);
  const reports = foe === null ? state.reports : foeReports(state.reports, foe);
  const entries = groupHarvests(reports.filter((report) => inTab(tab, report)));
  const onFoe = (id: string): void => {
    setFoe(id);
    noteGesture("reportsFoe");
  };
  const row = { state, lang, onRead: setOpen, ...(foe === null ? { onFoe } : {}) };
  return (
    <SheetFrame
      title={t("label.reports")}
      testId="journal-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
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
        <div className="story-foe-bar" data-testid="journal-foe-bar">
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
        <p className="story-none" data-testid="journal-none">
          {t("reports.none")}
        </p>
      )}
      <ol className="story-list" data-testid="journal-list">
        {entries.map((entry, index) => {
          const first = entry.kind === "one" ? entry.report : entry.reports[0];
          const key = `${String(first?.at)}-${first?.kind ?? ""}-${String(index)}`;
          return entry.kind === "one" ? (
            <JournalRow key={key} report={entry.report} fresh={entry.report.at > seen} {...row} />
          ) : (
            <HarvestGroup key={key} state={state} lang={lang} group={entry} onRead={setOpen} />
          );
        })}
      </ol>
      {open !== null && (
        <StoryReader
          state={state}
          lang={lang}
          report={open}
          onClose={() => {
            setOpen(null);
          }}
          {...actions}
          {...(foe === null ? { onFoe } : {})}
        />
      )}
    </SheetFrame>
  );
}

interface GroupProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly group: Extract<JournalEntry, { kind: "harvests" }>;
  readonly onRead: (report: BattleReport) => void;
}

/** Les récoltes rentrées à la suite, sur une ligne qui fait les comptes (QV-04) ; elle se déplie. */
function HarvestGroup({ state, lang, group, onRead }: GroupProps) {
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
    <li className="story-row is-harvest story-group" data-testid="journal-group">
      <span className="story-row-text">
        <strong className="story-row-title">
          {t("reports.harvestGroup").replace("{n}", String(group.reports.length))}
        </strong>
        <span className="story-row-time">
          {t("reports.ago").replace("{t}", formatAway(state.now - latest, lang))}
        </span>
        <ReportGains report={total} lang={lang} />
      </span>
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
        {t("reports.harvests")}
      </button>
      {open && (
        <ol className="story-list">
          {group.reports.map((report, index) => (
            <JournalRow
              key={`${String(report.at)}-${String(index)}`}
              state={state}
              lang={lang}
              report={report}
              onRead={onRead}
            />
          ))}
        </ol>
      )}
    </li>
  );
}
