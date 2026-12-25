import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import type { CheatAnswer, CheatRequest } from "./cheat";
import type { Community } from "./community";
import { mountLive } from "./liveHooks.fixture";
import { useGuardViews } from "./useGuardViews";
import type { GuardViews } from "./useGuardViews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const FIRST = {
  signalements: [{ id: 7, sorte: "meme_ip" as const, creeLe: 0, comptes: [] }],
  marquesDuJour: 2,
};
const CLEARED = { signalements: [], marquesDuJour: 2 };
const STATS = { players: 3 };

const settle = () => new Promise((done) => setTimeout(done, 0));

async function guard(...answers: readonly CheatAnswer[]) {
  const asked: CheatRequest[] = [];
  const left = [...answers];
  const community = {
    stats: () => Promise.resolve(STATS),
    cheat: (request: CheatRequest) => {
      asked.push(request);
      return Promise.resolve(left.shift() ?? null);
    },
  };
  const live = mountLive(useGuardViews, community as unknown as Community);
  await settle();
  return { read: () => live.tree() as GuardViews, asked };
}

describe("ce que voit un gardien dans « Ma partie »", () => {
  it("les statistiques et la triche se demandent une fois", async () => {
    const { read, asked } = await guard(FIRST);
    expect(read()).toMatchObject({ stats: STATS, cheat: FIRST });
    expect(asked).toEqual([{}]);
  });

  it("une panne ou un refus garde la liste déjà montrée", async () => {
    const { read } = await guard(FIRST, null, "refused");
    expect(await read().decide({ ecarter: 7 })).toBe("failed");
    expect(read().cheat).toBe(FIRST);
    expect(await read().decide({ ecarter: 7 })).toBe("refused");
    expect(read().cheat).toBe(FIRST);
  });

  it("une décision prise montre la liste à jour", async () => {
    const { read, asked } = await guard(FIRST, CLEARED);
    expect(await read().decide({ ecarter: 7 })).toBe("done");
    expect(read().cheat).toBe(CLEARED);
    expect(asked).toEqual([{}, { ecarter: 7 }]);
  });

  it("sans serveur, rien ne se demande ni ne se décide", async () => {
    const live = mountLive(useGuardViews, null as Community | null);
    const views = live.tree() as GuardViews;
    expect(views).toMatchObject({ stats: null, cheat: null });
    expect(await views.decide({ ecarter: 7 })).toBe("failed");
  });
});
