import type { CheatViewRead } from "@o27/data";
import { vi } from "vitest";
import type { CheatAnswer, CheatRequest } from "./cheat";
import type { Community, GameStats } from "./community";

export const STATS = { players: 3 } as GameStats;

export const CHEAT_VIEW: CheatViewRead = {
  signalements: [{ id: 7, sorte: "meme_ip", creeLe: 0, comptes: [] }],
  marquesDuJour: 2,
};

export function guardServer(found: GameStats | null, ...answers: readonly CheatAnswer[]) {
  const asked: CheatRequest[] = [];
  const left = [...answers];
  const stats = vi.fn(() => Promise.resolve(found));
  const service: Pick<Community, "stats" | "cheat"> = {
    stats,
    cheat: (request) => {
      asked.push(request);
      return Promise.resolve(left.shift() ?? null);
    },
  };
  return { community: service as Community, asked, stats };
}
