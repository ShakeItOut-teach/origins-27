import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useMemo, useRef, useState } from "react";
import { noteGesture } from "../game/gestures";
import { SIDE_ICON } from "../game/cutIcons";
import { factIcons, legendOf, line } from "../game/facts";
import type { Fact, FactIcon } from "../game/facts";
import { foeReports, groupHarvests, inTab } from "../game/journal";
import {
  harvestGroupHead,
  reportAgo,
  reportGains,
  reportHead,
  turnbackFact,
} from "../game/reportFacts";
import { spyFacts } from "../game/spyText";
import type { JournalEntry, JournalTab } from "../game/journal";
import { hasBattle } from "../game/reportText";
import type { BattleReport } from "../game/reportText";
import { storyFoe } from "../game/story";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { useLegend } from "../game/useLegend";
import { IconLegend, LegendButton } from "./IconLegend";
import { JournalRow, ReportGains } from "./JournalRow";
import { StoryReader } from "./LazyStoryReader";
import { SheetFrame } from "./SheetFrame";
import type { StoryActions } from "./StoryNext";
import "./Journal.css";
import "./WaitBadge.css";

const TABS: readonly JournalTab[] = ["all", "fights", "harvests"];

type HarvestEntry = Extract<JournalEntry, { kind: "harvests" }>;

/**
 * Le rapport qui fait les comptes d'un groupe de récoltes, à la date du plus récent : un seul pour la
 * ligne et pour sa légende, qui nomme ainsi les icônes que la ligne montre (G-60).
 */
function groupTotal(group: HarvestEntry, latest: number): Report {
  const { sugar, bricks, proteins, lost } = group;
  return {
    at: latest,
    kind: "harvest",
    won: true,
    who: "",
    troops: 0,
    sugar,
    bricks,
    proteins,
    lost,
  };
}

/** Les faits que montre une ligne : la légende de la page nomme chaque icône vue (G-60). */
function rowFacts(state: PlayerState, lang: Lang, entry: JournalEntry): Fact[] {
  if (entry.kind === "harvests") {
    const total = groupTotal(entry, entry.reports[0]?.at ?? state.now);
    return [harvestGroupHead(lang, entry.reports.length), ...reportGains(lang, total)];
  }
  const report = entry.report;
  const why = turnbackFact(lang, report);
  return [
    reportHead(lang, state, report),
    ...reportGains(lang, report),
    ...(why === null ? [] : [why]),
    ...spyFacts(lang, report),
  ];
}

/** L'icône du camp d'en face d'un combat, posée sur son portrait (G-57) : la légende la nomme. */
function campIcon(state: PlayerState, entry: JournalEntry): FactIcon[] {
  if (entry.kind === "harvests" || !hasBattle(entry.report)) return [];
  return [line(SIDE_ICON[storyFoe(state, entry.report, entry.report.battle).camp])];
}

interface Props extends Omit<StoryActions, "onFoe"> {
  readonly state: PlayerState;
  readonly lang: Lang;
  /**
   * L'instant du dernier rapport vu avant cette visite : ce qui est plus récent est « nouveau ».
   * Figé par l'application à l'ouverture de la page, avant qu'elle ne marque tout comme lu.
   */
  readonly seen: number;
  readonly onClose: () => void;
}

/**
 * Les Récits (ADR 0144) : attaques envoyées et subies, chasses, récoltes, du plus récent au plus
 * ancien. Un combat se touche, et son récit s'ouvre en quatre images.
 */
export function JournalSheet({ state, lang, seen, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [tab, setTab] = useState<JournalTab>("all");
  // QV-05 : les rapports d'un seul rival, quand le joueur a touché son nom.
  const [foe, setFoe] = useState<string | null>(null);
  const [open, setOpen] = useState<BattleReport | null>(null);
  // Les lignes ne changent qu'avec les rapports, l'onglet ou le rival choisi (F-16).
  const entries = useMemo(() => {
    const reports = foe === null ? state.reports : foeReports(state.reports, foe);
    return groupHarvests(reports.filter((report) => inTab(tab, report)));
  }, [state.reports, foe, tab]);
  const onFoe = (id: string): void => {
    setFoe(id);
    noteGesture("reportsFoe");
  };
  const row = { state, lang, onRead: setOpen, ...(foe === null ? { onFoe } : {}) };
  const legend = useLegend("legendReports");
  // La légende ne se calcule qu'ouverte, une fois par liste (F-16) ; le « ? » dès une ligne. Elle
  // ne lit que des icônes, qui ne bougent pas d'un tic à l'autre : l'état du moment suffit, et elle
  // ne se refait qu'avec les lignes.
  const shown = legend.open;
  const now = useRef(state);
  now.current = state;
  const legendEntries = useMemo(
    () =>
      shown
        ? legendOf(lang, [
            ...factIcons(entries.flatMap((entry) => rowFacts(now.current, lang, entry))),
            ...entries.flatMap((entry) => campIcon(now.current, entry)),
          ])
        : [],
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
        {entries.length > 0 && <LegendButton legend={legend} label={t("legend.open")} />}
      </div>
      <IconLegend legend={legend} label={t("legend.title")} entries={legendEntries} />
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
            <HarvestGroup
              key={key}
              state={state}
              lang={lang}
              group={entry}
              seen={seen}
              onRead={setOpen}
            />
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
  readonly group: HarvestEntry;
  /** Le dernier rapport vu : ce qui est plus récent porte la marque « nouveau » (ADR 0144). */
  readonly seen: number;
  readonly onRead: (report: BattleReport) => void;
}

/** Les récoltes rentrées à la suite, sur une ligne qui fait les comptes (QV-04) ; elle se déplie. */
function HarvestGroup({ state, lang, group, seen, onRead }: GroupProps) {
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
      {latest > seen && (
        <span className="wait-badge is-alert" data-testid="journal-new">
          <span className="voice-only">{t("story.unread")}</span>
        </span>
      )}
      <button
        type="button"
        className="button button-quiet button-small"
        aria-expanded={open}
        data-testid="journal-group-open"
        onClick={() => {
          if (!open) noteGesture("harvestGroupOpen");
          setOpen(!open);
        }}
      >
        {t(open ? "reports.harvestsHide" : "reports.harvestsShow")}
      </button>
      {open && (
        <ol className="story-list">
          {group.reports.map((report, index) => (
            <JournalRow
              key={`${String(report.at)}-${String(index)}`}
              state={state}
              lang={lang}
              report={report}
              fresh={report.at > seen}
              onRead={onRead}
            />
          ))}
        </ol>
      )}
    </li>
  );
}
