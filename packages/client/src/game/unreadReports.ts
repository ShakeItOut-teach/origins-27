import type { Report } from "@o27/core";
import { useState } from "react";

const keyOf = ({ at, kind, who }: Report): string => `${String(at)}-${kind}-${who}`;

export interface UnreadReports {
  readonly unread: (report: Report) => boolean;
  readonly read: (reports: readonly Report[]) => void;
}

export function useUnreadReports(seen: number): UnreadReports {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  return {
    unread: (report) => report.at > seen && !opened.has(keyOf(report)),
    read: (reports) => {
      setOpened((before) => new Set([...before, ...reports.map(keyOf)]));
    },
  };
}
