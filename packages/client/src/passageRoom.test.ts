import { describe, expect, it, vi } from "vitest";
import type { Browser } from "./addressBoot";
import { shelf } from "./game/keptServer.fixture";
import { passageDeps } from "./passageRoom";

describe("se taire en rendant la partie (ADR 0237)", () => {
  function silent(push: Browser["push"]) {
    const calls: string[] = [];
    const timers: (() => void)[] = [];
    const browser = {
      ...{ push, storage: () => shelf(), now: () => 0, locks: undefined },
      later: (run: () => void) => timers.push(run),
      fetch: (url: string, init: { readonly body: string }) => {
        calls.push(`${url} ${init.body}`);
        return Promise.resolve(new Response("{}"));
      },
    } as unknown as Browser;
    vi.stubGlobal("window", { crypto });
    const { silence } = passageDeps({ server: { url: "https://serveur.test", key: "k" }, browser });
    vi.unstubAllGlobals();
    return { calls, timers, done: silence?.("A1") };
  }

  it("le serveur et l'appareil oublient l'abonnement", async () => {
    let left = 0;
    const unsubscribe = () => Promise.resolve((left += 1) > 0);
    const { calls, done } = silent(() => Promise.resolve({ endpoint: "https://ici", unsubscribe }));
    await done;
    expect(calls).toEqual([
      'https://serveur.test/functions/v1/jeu/notifications {"action":"unsubscribe","endpoint":"https://ici"}',
    ]);
    expect(left).toBe(1);
  });

  it("un appareil qui ne répond pas ne retient pas le départ", async () => {
    const { timers, done } = silent(() => new Promise(() => undefined));
    for (const run of timers) run();
    await expect(done).resolves.toBeUndefined();
  });
});
