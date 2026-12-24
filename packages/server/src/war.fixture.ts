import {
  DAY_MS,
  advance,
  capacity,
  createPlayer,
  deserializeState,
  humanCard,
  oceanRivals,
  partyOf,
  readCrowd,
  serializeState,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, BANNER_IDS } from "@o27/data";
import type { BannerId, PathId } from "@o27/data";
import { createMemoryRepository, createMemoryWar } from "./memory";
import type { ServerDeps } from "./service";

export const SEASON = 1_800_000_000_000;
export const NOW = SEASON + 9 * DAY_MS + 12 * 3_600_000;
export const ALICE = "joueur-alice";
export const BOB = "joueur-bob";
export const CAROL = "joueur-carol";

export function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function flag(index: number): BannerId {
  const found = BANNER_IDS[index];
  if (found === undefined) throw new Error("bannière attendue");
  return found;
}

function human(seed: number, slot: number, hunters: number, banner: BannerId, season = SEASON) {
  const at = NOW;
  const born = createPlayer(seed, season, at, { worldSeed: 27, slot });
  const ready: PlayerState = {
    ...born,
    tier: 9,
    energy: BALANCE.energy.max,
    organelles: { ...born.organelles, receptor: 5, vacuole: born.organelles.vacuole + 30 },
    spies: 5,
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: at + 20 * DAY_MS,
  };
  const half = (res: "sugar" | "bricks" | "proteins"): number =>
    Math.floor(capacity(ready, res) / 2);
  const rich = advance(
    {
      ...ready,
      resources: { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") },
    },
    at,
  ).state;
  if (rich.alliance === null) throw new Error("alliance attendue");
  return { ...rich, alliance: { ...rich.alliance, banner } };
}

export const AS_BORN = (state: PlayerState): PlayerState => state;

export async function world(
  season = SEASON,
  aliceBody: PathId | null = null,
  dress: { alice: typeof AS_BORN; bob: typeof AS_BORN } = { alice: AS_BORN, bob: AS_BORN },
) {
  const repo = createMemoryRepository();
  const war = createMemoryWar(repo);
  const time = { now: NOW };
  const born = human(7, 4, 60, flag(0), season);
  const alice0: PlayerState =
    aliceBody === null
      ? born
      : {
          ...born,
          paths: {
            breath: { path: "photosynthesis", at: NOW - 3 * DAY_MS },
            sense: { path: "ocellus", at: NOW - 2 * DAY_MS },
            body: { path: aliceBody, at: NOW - DAY_MS },
          },
        };
  const fartherThanCarol = oceanRivals(alice0)[5];
  if (fartherThanCarol === undefined) throw new Error("voisin attendu");
  const bob0 = human(8, Number(fartherThanCarol.id.slice(2)), 10, flag(1), season);
  const spot = oceanRivals(bob0).find((rival) => rival.id !== `o:${String(alice0.slot)}`);
  if (spot === undefined) throw new Error("voisin attendu");
  const carol0 = human(9, Number(spot.id.slice(2)), 30, flag(1), season);
  const seeds: [string, PlayerState][] = [
    [ALICE, dress.alice(alice0)],
    [BOB, dress.bob(bob0)],
    [CAROL, carol0],
  ];
  for (const [player, state] of seeds) {
    await repo.commit({
      playerId: player,
      expectedVersion: 0,
      state: serializeState(state),
      order: null,
    });
    war.place(state.slot, player);
  }
  const crowd = async () => {
    const cards = [];
    for (const [player] of seeds) {
      const stored = await repo.load(player);
      if (stored !== null) cards.push(humanCard(deserializeState(stored.state)));
    }
    return readCrowd({ cards });
  };
  const deps: ServerDeps = {
    repo,
    war,
    crowd,
    clock: () => time.now,
    newSeed: () => 1,
    seasonStart: season,
    worldSeed: 27,
  };
  return { repo, war, time, deps, alice0, bob0, carol0 };
}

export async function stateOf(repo: ReturnType<typeof createMemoryRepository>, player: string) {
  const stored = await repo.load(player);
  if (stored === null) throw new Error("partie attendue");
  return deserializeState(stored.state);
}
