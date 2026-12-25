import { occupantSince } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useMemo, useState } from "react";
import { noteGesture } from "../game/gestures";
import { legendOf } from "../game/facts";
import { foeReports, groupHarvests, inTab } from "../game/journal";
import { groupTotal, journalIcons } from "../game/journalLegend";
import { harvestGroupHead, reportAgo } from "../game/reportFacts";
import { rivalOrUnknown } from "../game/reportText";
import type { JournalEntry, JournalTab } from "../game/journal";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { useLegend } from "../game/useLegend";
import { useUnreadReports } from "../game/unreadReports";
import { IconLegend, LegendButton } from "./IconLegend";
import { JournalRow, NewMark, ReportGains } from "./JournalRow";
import { BattleSheet } from "./LazyBattleSheet";
import { SheetFrame } from "./SheetFrame";
import type { StoryActions } from "./StoryNext";
import "./Journal.css";
import "./WordChoice.css";

const TABS: readonly JournalTab[] = ["all", "fights", "harvests"];

type HarvestEntry = Extract<JournalEntry, { kind: "harvests" }>;

interface Props extends Omit<StoryActions, "onFoe"> {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly isNew: (report: Report) => boolean;
  readonly onClose: () => void;
}

export function JournalSheet({ state, lang, isNew, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [tab, setTab] = useState<JournalTab>("all");
  // QV-05 : les rapports d'un seul rival, quand le joueur a touché son nom.
  const [foe, setFoe] = useState<Report | null>(null);
  const since = foe === null ? 0 : occupantSince(state, foe.who);
  const [open, setOpen] = useState<Report | null>(null);
  // Les lignes ne changent qu'avec les rapports, l'onglet ou le rival choisi (F-16).
  const entries = useMemo(() => {
    const reports = foe === null ? state.reports : foeReports(state.reports, foe, since);
    return groupHarvests(reports.filter((report) => inTab(tab, report)));
  }, [state.reports, foe, tab, since]);
  const onFoe = (report: Report): void => {
    setFoe(report);
    noteGesture("reportsFoe");
  };
  const { unread, read } = useUnreadReports(isNew);
  const onRead = (report: Report): void => {
    read([report]);
    setOpen(report);
  };
  const row = { state, lang, onRead, ...(foe === null ? { onFoe } : {}) };
  const legend = useLegend("legendReports");
  const shown = legend.open;
  const legendEntries = useMemo(
    () => (shown ? legendOf(lang, journalIcons(lang, entries)) : []),
    [shown, entries, lang],
  );
  return (
    <SheetFrame
      title={t("label.reports")}
      testId="journal-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <div className="story-tabs">
        <div className="word-choices" role="tablist">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`word-choice${tab === id ? " is-on" : ""}`}
              data-testid={`journal-tab-${id}`}
              onClick={() => {
                setTab(id);
              }}
            >
              {t(`reports.${id}`)}
            </button>
          ))}
        </div>
        {entries.length > 0 && <LegendButton legend={legend} label={t("legend.open")} />}
      </div>
      <IconLegend legend={legend} label={t("legend.title")} entries={legendEntries} />
      {foe !== null && (
        <FoeBar
          state={state}
          lang={lang}
          foe={foe}
          onAll={() => {
            setFoe(null);
          }}
        />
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
            <JournalRow key={key} report={entry.report} fresh={unread(entry.report)} {...row} />
          ) : (
            <HarvestGroup
              key={key}
              state={state}
              lang={lang}
              group={entry}
              fresh={entry.reports.some(unread)}
              onUnfold={() => {
                read(entry.reports);
              }}
              onRead={onRead}
            />
          );
        })}
      </ol>
      {open !== null && (
        <BattleSheet
          state={state}
          lang={lang}
          report={open}
          known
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

interface FoeBarProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly foe: Report;
  readonly onAll: () => void;
}

export function FoeBar({ state, lang, foe, onAll }: FoeBarProps) {
  return (
    <div className="story-foe-bar" data-testid="journal-foe-bar">
      <strong>{rivalOrUnknown(lang, state, foe.who, "alone", foe.at)}</strong>
      <button type="button" className="link-button" data-testid="journal-foe-all" onClick={onAll}>
        {translate(lang, "reports.foeAll")}
      </button>
    </div>
  );
}

interface GroupProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly group: HarvestEntry;
  readonly fresh: boolean;
  readonly onUnfold: () => void;
  readonly onRead: (report: Report) => void;
}

/** Les récoltes rentrées à la suite, sur une ligne qui fait les comptes (QV-04) ; elle se déplie. */
function HarvestGroup({ state, lang, group, fresh, onUnfold, onRead }: GroupProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const [open, setOpen] = useState(false);
  const latest = group.reports[0]?.at ?? state.now;
  const total = groupTotal(group, latest);
  return (
    <li className="story-row is-harvest story-group" data-testid="journal-group">
      <span className="story-row-text">
        <FactView className="story-row-title" fact={harvestGroupHead(lang, group.reports.length)} />
        <FactView className="story-row-time" fact={reportAgo(lang, state, latest)} />
        <ReportGains report={total} lang={lang} />
      </span>
      <button
        type="button"
        className="button button-quiet button-small"
        aria-expanded={open}
        data-testid="journal-group-open"
        onClick={() => {
          if (!open) noteGesture("harvestGroupOpen");
          onUnfold();
          setOpen(!open);
        }}
      >
        {t(open ? "reports.harvestsHide" : "reports.harvestsShow")}
        {fresh && (
          <>
            {" "}
            <NewMark lang={lang} />
          </>
        )}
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
