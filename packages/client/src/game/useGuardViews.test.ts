import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import type { CheatAnswer } from "./cheat";
import type { Community } from "./community";
import { CHEAT_VIEW, STATS, guardServer } from "./guard.fixture";
import { answersIn, mountLive } from "./liveHooks.fixture";
import { useGuardViews } from "./useGuardViews";
import type { GuardViews } from "./useGuardViews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const CLEARED = { signalements: [], marquesDuJour: 2 };

async function guard(...answers: readonly CheatAnswer[]) {
  const { community, asked, stats } = guardServer(STATS, ...answers);
  const live = mountLive(useGuardViews, community);
  await answersIn();
  return { read: () => live.tree() as GuardViews, asked, stats };
}

describe("ce que voit un gardien dans « Ma partie »", () => {
  it("les statistiques et la triche se demandent une fois", async () => {
    const { read, asked, stats } = await guard(CHEAT_VIEW);
    expect(read()).toMatchObject({ stats: STATS, cheat: CHEAT_VIEW });
    expect(asked).toEqual([{}]);
    expect(stats).toHaveBeenCalledTimes(1);
  });

  it("une panne ou un refus garde la liste déjà montrée", async () => {
    const { read } = await guard(CHEAT_VIEW, null, "refused");
    expect(await read().decide({ ecarter: 7 })).toBe("failed");
    expect(read().cheat).toBe(CHEAT_VIEW);
    expect(await read().decide({ ecarter: 7 })).toBe("refused");
    expect(read().cheat).toBe(CHEAT_VIEW);
  });

  it("une décision prise montre la liste à jour", async () => {
    const { read, asked } = await guard(CHEAT_VIEW, CLEARED);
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
