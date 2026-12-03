// La fermeture de la saison côté serveur (R-139, étape A) : à partir de la fin, plus aucun ordre
// n'est accepté, une visite rend la partie figée, et personne n'entre dans une saison fermée.
import { DAY_MS, seasonEndOf } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const BOB = "joueur-bob";
const START = 1_800_000_000_000;
const END = START + SEASON_DAYS * DAY_MS;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function harvest(n: number) {
  return { orderId: id(n), order: { type: "harvest", taps: 1 } };
}

function setup() {
  const time = { now: END - 60_000 };
  const deps: ServerDeps = {
    repo: createMemoryRepository(),
    clock: () => time.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  return { deps, time };
}

describe("la saison fermée, côté serveur", () => {
  it("la fin de la saison est celle que le moteur calcule", () => {
    expect(seasonEndOf(START)).toBe(END);
  });

  it("refuse tout ordre à partir de la fin, avec le code `closed`", async () => {
    const { deps, time } = setup();
    expect((await handleOrder(deps, ALICE, harvest(1))).status).toBe("done");
    time.now = END;
    expect(await handleOrder(deps, ALICE, harvest(2))).toEqual({ status: "closed" });
    time.now = END + 3 * DAY_MS;
    expect(await handleOrder(deps, ALICE, harvest(3))).toEqual({ status: "closed" });
  });

  it("un ordre traité avant la fin et renvoyé après rend sa première réponse (B-05)", async () => {
    const { deps, time } = setup();
    const first = await handleOrder(deps, ALICE, harvest(1));
    time.now = END + DAY_MS;
    const again = await handleOrder(deps, ALICE, harvest(1));
    expect(again.status).toBe("done");
    if (first.status !== "done" || again.status !== "done") return;
    expect(again.replayed).toBe(true);
    expect(again.outcome).toEqual(first.outcome);
  });

  it("une visite après la fin rend la partie figée à la fin, et la même à chaque visite", async () => {
    const { deps, time } = setup();
    await handleOrder(deps, ALICE, harvest(1));
    time.now = END + DAY_MS;
    const seen = await handleState(deps, ALICE);
    time.now = END + 30 * DAY_MS;
    const later = await handleState(deps, ALICE);
    expect(seen.status).toBe("done");
    expect(later.status).toBe("done");
    if (seen.status !== "done" || later.status !== "done") return;
    expect(seen.state.now).toBe(END);
    expect(later.state).toEqual(seen.state);
    expect(later.created).toBe(false);
  });

  it("personne n'entre dans une saison fermée : ni partie neuve, ni place prise", async () => {
    const { deps, time } = setup();
    time.now = END;
    expect(await handleState(deps, BOB)).toEqual({ status: "closed" });
    expect(await handleOrder(deps, BOB, harvest(1))).toEqual({ status: "closed" });
    expect(await deps.repo.load(BOB)).toBeNull();
  });
});
