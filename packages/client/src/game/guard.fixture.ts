import type { CheatViewRead } from "@o27/data";
import type { NameJudgeRequest, ReportedNames } from "@o27/data/name-reports";
import { vi } from "vitest";
import type { CheatAnswer, CheatRequest } from "./cheat";
import type { Community, GameStats } from "./community";

export const STATS = { players: 3 } as GameStats;

export const CHEAT_VIEW: CheatViewRead = {
  signalements: [{ id: 7, sorte: "meme_ip", creeLe: 0, comptes: [] }],
  marquesDuJour: 2,
};

export const REPORTED: ReportedNames = {
  names: [
    {
      ...{ id: 7, name: "Vilain", species: "Lycozoon abyssalis", now: "Vilain" },
      ...{ former: ["Velum", "Nacre"], reports: 3, since: Date.UTC(2026, 11, 27, 9), own: false },
    },
  ],
};

export function guardServer(found: GameStats | null, ...answers: readonly CheatAnswer[]) {
  const asked: CheatRequest[] = [];
  const left = [...answers];
  const stats = vi.fn(() => Promise.resolve(found));
  const names: NameJudgeRequest[] = [];
  const told: (object | Error | number)[] = [REPORTED];
  const service: Pick<Community, "stats" | "cheat" | "reportedNames"> = {
    reportedNames: (request) => {
      names.push(request);
      const next = told.shift() ?? 500;
      if (next instanceof Error) return Promise.reject(next);
      return Promise.resolve(
        typeof next === "number" ? new Response("{}", { status: next }) : Response.json(next),
      );
    },
    stats,
    cheat: (request) => {
      asked.push(request);
      return Promise.resolve(left.shift() ?? null);
    },
  };
  return { community: service as Community, asked, stats, names, told };
}
