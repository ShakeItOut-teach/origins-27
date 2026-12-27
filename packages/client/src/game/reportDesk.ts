import { createContext } from "react";
import type { AskName } from "./naming";
import type { GameStore } from "./store";

export interface ReportDesk {
  readonly ask: AskName;
  readonly store: Pick<GameStore, "nameReported">;
}

export const NameReports = createContext<ReportDesk | null>(null);
