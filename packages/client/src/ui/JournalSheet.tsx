import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useState } from "react";
import { inTab } from "../game/journal";
import type { JournalTab } from "../game/journal";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { JournalRow } from "./JournalRow";
import type { RowActions } from "./JournalRow";
import { SheetFrame } from "./SheetFrame";

const TABS: readonly JournalTab[] = ["all", "fights", "harvests"];

interface Props extends RowActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Le journal : attaques envoyées et subies, chasses, récoltes, du plus récent au plus ancien. */
export function JournalSheet({ state, lang, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [tab, setTab] = useState<JournalTab>("all");
  const shown = state.reports.filter((report) => inTab(tab, report));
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
      {shown.length === 0 && (
        <p className="sheet-building" data-testid="journal-none">
          {t("reports.none")}
        </p>
      )}
      <ol className="journal" data-testid="journal-list">
        {shown.map((report, index) => (
          <JournalRow
            key={`${String(report.at)}-${report.kind}-${String(index)}`}
            state={state}
            lang={lang}
            report={report}
            {...actions}
          />
        ))}
      </ol>
    </SheetFrame>
  );
}
