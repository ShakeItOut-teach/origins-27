// Redemander le podium (R-139, tâche A5) : tant qu'il se compte, à intervalle régulier ; après
// une panne, de plus en plus loin, et chaque joueur à sa propre seconde. La panne se dit à l'écran.
import { SEASON_CLOSING } from "@o27/data";
import { describe, expect, it } from "vitest";
import type { ClosedSpecies, PodiumReply } from "./podium";
import {
  PODIUM_START,
  mineNote,
  podiumNote,
  podiumOffsetSeconds,
  podiumWaitMs,
  pollPodium,
} from "./podium-poll";
import type { PodiumView } from "./podium-poll";

const SPECIES: ClosedSpecies = {
  name: "Velox",
  banner: null,
  landed: false,
  landedDay: null,
  lineage: null,
  families: [],
  mutations: [],
  zone: 2,
  nucleus: 1,
  power: 10,
  cell: 5,
  kills: 0,
};
const PODIUM = { players: [], banners: [], firsts: [], apex: [], lineages: [] };
const COUNTING: PodiumReply = { podium: null, mine: null };
const READY: PodiumReply = {
  podium: PODIUM,
  mine: { world: 1, worldRank: 4, seasonRank: 40, species: SPECIES },
};

/** Un réseau qui compte ses écoutes 'online' : ajoutées moins retirées. */
class ListeningNetwork extends EventTarget {
  listening = 0;
  override addEventListener(...args: Parameters<EventTarget["addEventListener"]>): void {
    this.listening += 1;
    super.addEventListener(...args);
  }
  override removeEventListener(...args: Parameters<EventTarget["removeEventListener"]>): void {
    this.listening -= 1;
    super.removeEventListener(...args);
  }
}

/** Un faux serveur qui rend les réponses dans l'ordre, et une fausse minuterie qui les note. */
function harness(replies: readonly (PodiumReply | null | "error")[], network?: EventTarget) {
  const answers = [...replies];
  const waits: number[] = [];
  const views: PodiumView[] = [];
  let next: (() => void) | null = null;
  let asked = 0;
  const stop = pollPodium({
    load: () => {
      asked += 1;
      const answer = answers.shift() ?? null;
      return answer === "error" ? Promise.reject(new Error("coupé")) : Promise.resolve(answer);
    },
    onView: (view) => views.push(view),
    offsetSeconds: 7,
    ...(network === undefined ? {} : { network }),
    later: (run, ms) => {
      waits.push(ms);
      next = run;
      return () => {
        next = null;
      };
    },
  });
  return {
    waits,
    views,
    stop,
    asked: () => asked,
    /** Laisse passer la réponse en cours, puis lance la demande suivante si elle est prévue. */
    async step() {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      const run = next;
      next = null;
      run?.();
    },
  };
}

/** Laisse passer une réponse en cours, sans lancer la demande suivante. */
async function flush(): Promise<void> {
  for (let index = 0; index < 3; index++) await Promise.resolve();
}

describe("redemander le podium", () => {
  it("le demande tout de suite, puis chaque minute tant qu'il se compte, puis s'arrête", async () => {
    const poll = harness([COUNTING, COUNTING, READY]);
    expect(poll.asked()).toBe(1);
    await poll.step();
    await poll.step();
    await poll.step();
    expect(poll.asked()).toBe(3);
    const minute = (SEASON_CLOSING.podiumPollSeconds + 7) * 1000;
    expect(poll.waits).toEqual([minute, minute]);
    expect(poll.views.at(-1)).toEqual({ reply: READY, failed: false });
  });

  it("une panne se voit, et l'attente double à chaque échec, jusqu'à son plafond", async () => {
    const poll = harness(["error", null, null, null, null, null, null]);
    for (let index = 0; index < 7; index++) await poll.step();
    expect(poll.views[0]).toEqual({ reply: null, failed: true });
    const base = SEASON_CLOSING.podiumPollSeconds;
    expect(poll.waits.slice(0, 3)).toEqual([
      (2 * base + 7) * 1000,
      (4 * base + 7) * 1000,
      (8 * base + 7) * 1000,
    ]);
    expect(Math.max(...poll.waits)).toBe((SEASON_CLOSING.podiumRetryMaxSeconds + 7) * 1000);
  });

  it("après une panne, garde la dernière réponse lue et reprend le pas d'une minute", async () => {
    const poll = harness([COUNTING, null, COUNTING]);
    await poll.step();
    await poll.step();
    await poll.step();
    expect(poll.views[1]).toEqual({ reply: COUNTING, failed: true });
    expect(poll.views[2]).toEqual({ reply: COUNTING, failed: false });
    expect(poll.waits.at(-1)).toBe((SEASON_CLOSING.podiumPollSeconds + 7) * 1000);
  });

  it("s'arrête quand l'écran se ferme, même avec une réponse en route", async () => {
    const poll = harness([COUNTING]);
    poll.stop();
    await poll.step();
    expect(poll.views).toEqual([]);
    expect(poll.waits).toEqual([]);
  });

  it("panne, puis retour du réseau : nouvelle demande immédiate, au pas ordinaire", async () => {
    const network = new EventTarget();
    const poll = harness([null, null, COUNTING], network);
    await poll.step();
    await flush();
    expect(poll.asked()).toBe(2);
    network.dispatchEvent(new Event("online"));
    expect(poll.asked()).toBe(3);
    await poll.step();
    expect(poll.views.at(-1)).toEqual({ reply: COUNTING, failed: false });
    expect(poll.waits.at(-1)).toBe((SEASON_CLOSING.podiumPollSeconds + 7) * 1000);
  });

  it("sans panne, le retour du réseau ne change rien ; arrêté, plus d'écoute", async () => {
    const network = new EventTarget();
    const calm = harness([COUNTING], network);
    await flush();
    network.dispatchEvent(new Event("online"));
    expect(calm.asked()).toBe(1);
    const stopped = harness([null], network);
    await flush();
    stopped.stop();
    network.dispatchEvent(new Event("online"));
    expect(stopped.asked()).toBe(1);
  });

  it("arrêté, il retire son écoute du réseau", async () => {
    const network = new ListeningNetwork();
    const poll = harness([COUNTING], network);
    await flush();
    expect(network.listening).toBe(1);
    poll.stop();
    expect(network.listening).toBe(0);
  });

  it("chaque joueur a sa seconde, tirée de sa graine et non du hasard", () => {
    const spread = SEASON_CLOSING.podiumSpreadSeconds;
    expect(podiumOffsetSeconds(12_345)).toBe(podiumOffsetSeconds(12_345));
    expect(podiumOffsetSeconds(0)).toBe(0);
    expect(podiumOffsetSeconds(spread)).toBe(spread);
    expect(podiumOffsetSeconds(spread + 1)).toBe(0);
    expect(podiumOffsetSeconds(-1)).toBe(spread);
    expect(podiumWaitMs(0, 0)).toBe(SEASON_CLOSING.podiumPollSeconds * 1000);
  });
});

describe("ce que dit l'écran en attendant", () => {
  it("sans serveur, le podium se lit en ligne", () => {
    expect(podiumNote(PODIUM_START, true)).toBe("closing.offline");
    expect(mineNote(PODIUM_START, true)).toBe("closing.offline");
  });

  it("avant la première réponse, il lit ; il ne dit pas encore que la partie se fige", () => {
    expect(podiumNote(PODIUM_START, false)).toBe("closing.loading");
    expect(mineNote(PODIUM_START, false)).toBe("closing.loading");
  });

  it("une panne n'a pas l'air d'une attente", () => {
    const failed = { reply: null, failed: true };
    expect(podiumNote(failed, false)).toBe("closing.failed");
    expect(mineNote(failed, false)).toBe("closing.failed");
    expect(podiumNote({ reply: COUNTING, failed: true }, false)).toBe("closing.failed");
  });

  it("le podium se compte, la partie se fige ; prêt, il se montre", () => {
    const counting = { reply: COUNTING, failed: false };
    expect(podiumNote(counting, false)).toBe("closing.counting");
    expect(mineNote(counting, false)).toBe("closing.notFrozen");
    expect(podiumNote({ reply: READY, failed: false }, false)).toBeNull();
    expect(mineNote({ reply: READY, failed: false }, false)).toBeNull();
  });

  it("le podium prêt sans ligne du joueur : il le dit, au lieu d'attendre pour toujours", () => {
    const absent = { reply: { podium: PODIUM, mine: null }, failed: false };
    expect(mineNote(absent, false)).toBe("closing.noGame");
  });
});
