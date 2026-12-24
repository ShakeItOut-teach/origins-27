import type { Report } from "@o27/core";
import { useState } from "react";
import { combatKey } from "./combatQueue";

export interface UnreadReports {
  readonly unread: (report: Report) => boolean;
  readonly read: (reports: readonly Report[]) => void;
}

export function useUnreadReports(isNew: (report: Report) => boolean): UnreadReports {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  return {
    unread: (report) => isNew(report) && !opened.has(combatKey(report)),
    read: (reports) => {
      setOpened((before) => new Set([...before, ...reports.map(combatKey)]));
    },
  };
}
