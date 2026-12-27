import type { CheatViewRead } from "@o27/data";
import type { NameJudgeRequest } from "@o27/data/name-reports";
import { useEffect, useState } from "react";
import { cheatOutcome, cheatViewOf } from "./cheat";
import type { CheatOutcome, CheatRequest } from "./cheat";
import type { Community, GameStats } from "./community";
import { askReportedNames, readReportedNames } from "./reportedNames";
import type { NameOutcome, NamesView } from "./reportedNames";

export interface GuardViews {
  readonly stats: GameStats | null;
  readonly cheat: CheatViewRead | null;
  readonly names: NamesView;
  readonly decide: (request: CheatRequest) => Promise<CheatOutcome>;
  readonly decideName: (request: NameJudgeRequest) => Promise<NameOutcome>;
  readonly readNames: () => Promise<boolean>;
}

export function useGuardViews(community: Community | null): GuardViews {
  const [stats, setStats] = useState<GameStats | null>(null);
  const [cheat, setCheat] = useState<CheatViewRead | null>(null);
  const [names, setNames] = useState<NamesView>(null);
  useEffect(() => {
    if (community === null) return;
    let alive = true;
    void community.stats().then((found) => {
      if (alive) setStats(found);
    });
    void community.cheat({}).then((found) => {
      const view = cheatViewOf(found);
      if (!alive || view === null) return;
      setCheat(view);
      void readReportedNames(community.reportedNames).then((waiting) => {
        if (alive) setNames(waiting);
      });
    });
    return () => {
      alive = false;
    };
  }, [community]);
  return {
    stats,
    cheat,
    names,
    decide: async (request) => {
      if (community === null) return "failed";
      const found = await community.cheat(request);
      setCheat((shown) => cheatViewOf(found) ?? shown);
      return cheatOutcome(found);
    },
    decideName: async (request) => {
      if (community === null) return "failed";
      const found = await askReportedNames(community.reportedNames, request);
      if (found === "tooMany") return found;
      setNames((shown) => found ?? shown);
      return found?.decided ?? "failed";
    },
    readNames: async () => {
      if (community === null) return false;
      const found = await readReportedNames(community.reportedNames);
      setNames(found);
      return found !== "failed";
    },
  };
}
