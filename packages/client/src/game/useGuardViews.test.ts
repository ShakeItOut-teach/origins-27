import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import type { CheatAnswer } from "./cheat";
import type { Community } from "./community";
import { CHEAT_VIEW, REPORTED, STATS, guardServer } from "./guard.fixture";
import { answersIn, mountLive } from "./liveHooks.fixture";
import { useGuardViews } from "./useGuardViews";
import type { GuardViews } from "./useGuardViews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const CLEARED = { signalements: [], marquesDuJour: 2 };

async function guard(...answers: readonly CheatAnswer[]) {
  const { community, asked, stats, names, told } = guardServer(STATS, ...answers);
  const live = mountLive(useGuardViews, community);
  await answersIn();
  return { read: () => live.tree() as GuardViews, asked, stats, names, told };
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
    expect(await views.decideName({ garder: 7 })).toBe("failed");
  });

  it("les noms signalés ne se demandent que pour un gardien", async () => {
    const guardian = await guard(CHEAT_VIEW);
    expect(guardian.read().names).toEqual(REPORTED);
    expect(guardian.names).toEqual([{}]);
    const other = await guard(null);
    expect(other.read().names).toBeNull();
    expect(other.names).toEqual([]);
  });

  it("une décision sur un nom rend son mot et la liste à jour ; une panne garde la liste", async () => {
    const { read, names, told } = await guard(CHEAT_VIEW);
    told.push(500, new Error("coupure"), { names: [] }, { names: [], decided: "kept" });
    for (const cut of ["panne", "coupure"]) {
      expect(await read().decideName({ garder: 7 }), cut).toBe("failed");
      expect(read().names).toEqual(REPORTED);
    }
    expect(await read().decideName({ garder: 7 })).toBe("failed");
    expect(await read().decideName({ retirer: 7 })).toBe("kept");
    expect(read().names).toMatchObject({ names: [] });
    expect(names.slice(1)).toEqual([{ garder: 7 }, { garder: 7 }, { garder: 7 }, { retirer: 7 }]);
  });

  it.each([500, 429, new Error("coupure")])(
    "la première lecture des noms en panne se dit et se relance : %s",
    async (cut) => {
      const { community, told } = guardServer(STATS, CHEAT_VIEW);
      told.unshift(cut, 500);
      const live = mountLive(useGuardViews, community);
      const read = () => live.tree() as GuardViews;
      await answersIn();
      expect(read().names).toBe("failed");
      expect(await read().readNames()).toBe(false);
      expect(read().names).toBe("failed");
      expect(await read().readNames()).toBe(true);
      expect(read().names).toEqual(REPORTED);
    },
  );

  it("trop de demandes : la décision rend tooMany et la liste reste", async () => {
    const { read, told } = await guard(CHEAT_VIEW);
    told.push(429);
    expect(await read().decideName({ garder: 7 })).toBe("tooMany");
    expect(read().names).toEqual(REPORTED);
  });
});
