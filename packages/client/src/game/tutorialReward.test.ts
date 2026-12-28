import { applyOrder, createPlayer, tutorialLoot } from "@o27/core";
import type { OrderResult } from "@o27/core";
import type { Order } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { startTutorial } from "./tutorial";
import { claimReward, rewardDue, rewardGains, shownReward } from "./tutorialReward";
import { openSession } from "./tutorialRun";
import type { TutorialReward } from "./tutorialReward";
import type { TutorialSession } from "./tutorialRun";

/** La récompense d'un tuto (ADR 0070) : quand la demander, et ce qu'on montre. */
const idle: TutorialSession = openSession({ done: new Set(), skipped: new Set() }, 0);
const running: TutorialSession = { ...idle, running: startTutorial("Harvest", 0) };
const finished: TutorialSession = { ...idle, know: { id: "Harvest", shownAt: 5 } };
const replayed: TutorialSession = { ...idle, know: { id: "Harvest", shownAt: 5, replay: true } };

describe("quand demander la récompense", () => {
  it("à la fin d'un tuto joué pour la première fois", () => {
    expect(rewardDue(running, finished)).toBe("Harvest");
  });

  it("pas pour un tuto rejoué, ni quand « À savoir » reste affiché", () => {
    expect(rewardDue(running, replayed)).toBeNull();
    expect(rewardDue(finished, finished)).toBeNull();
    expect(rewardDue(finished, idle)).toBeNull();
  });
});

describe("la demande au moteur", () => {
  const T0 = 1_800_000_000_000;
  const player = createPlayer(7, T0, T0);
  const send = (order: Order): OrderResult => applyOrder(player, order, T0);

  it("rend ce que le moteur a donné", () => {
    expect(claimReward("Harvest", send)).toEqual({ id: "Harvest", loot: tutorialLoot("Harvest") });
  });

  it("déjà donnée par ce que le joueur vient de faire : montrée, sans la redemander", () => {
    const loot = tutorialLoot("Attack");
    const event = { type: "tutorialRewarded", at: T0, tutorial: "Attack", loot } as const;
    const asked = vi.fn(send);
    expect(claimReward("Attack", asked, [event])).toEqual({ id: "Attack", loot });
    expect(asked).not.toHaveBeenCalled();
    expect(claimReward("Harvest", asked, [event])?.id).toBe("Harvest");
    expect(asked).toHaveBeenCalledOnce();
  });

  it("rien si le moteur refuse", () => {
    expect(claimReward("Hunt", send)).toBeNull();
  });
});

describe("ce qu'on montre", () => {
  const reward: TutorialReward = { id: "Harvest", loot: { sugar: 40, bricks: 0, proteins: 3 } };

  it("les gains non nuls, dans l'ordre des compteurs", () => {
    expect(rewardGains(reward)).toEqual([
      { resource: "sugar", amount: 40 },
      { resource: "proteins", amount: 3 },
    ]);
  });

  it("seulement sous « À savoir » du même tuto, joué pour la première fois", () => {
    expect(shownReward(reward, finished)).toBe(reward);
    expect(shownReward(reward, replayed)).toBeNull();
    expect(shownReward(reward, idle)).toBeNull();
    expect(shownReward(null, finished)).toBeNull();
    expect(shownReward(reward, { ...idle, know: { id: "Build", shownAt: 5 } })).toBeNull();
  });

  it("celle d'un tuto sans carte : dite hors de toute carte", () => {
    const quiet: TutorialReward = { ...reward, id: "Report" };
    expect(shownReward(quiet, idle)).toBe(quiet);
    expect(shownReward(quiet, finished)).toBeNull();
  });
});
