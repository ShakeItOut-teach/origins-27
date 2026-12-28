import { describe, expect, it } from "vitest";
import { settleAddress } from "../addressBoot";
import { SERVER, createWorld } from "./addressWorld.fixture";
import type { Visit } from "./addressWorld.fixture";
import { ARRIVAL_KEY, readArrival, readPending } from "./newAddress";
import { SESSION_KEY, loadSession } from "./session";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";
const MINUTE = 60_000;

type World = ReturnType<typeof createWorld>;

function withGame() {
  const world = createWorld();
  const mine = world.server.player(true, 30);
  world.storageOf(OLD).setItem(SESSION_KEY, JSON.stringify(mine));
  return { world, me: world.server.userOf(mine.access) };
}

function urlAfter(visit: Visit): string {
  if (visit.kind !== "went") throw new Error("la page n'est pas partie");
  return visit.url;
}

async function departFrom(world: World) {
  const asked = urlAfter(await world.visit(`https://${OLD}/`));
  const device = urlAfter(await world.visit(asked));
  return urlAfter(await world.visit(device));
}

async function returnedFrom(world: World) {
  world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
  return urlAfter(await world.visit(`https://${OLD}/`));
}

function viewOf(visit: Visit) {
  return visit.kind === "opened" ? (visit.boot?.view ?? null) : visit;
}

function playerAt(world: World, host: string) {
  const session = loadSession(world.storageOf(host), SESSION_KEY);
  return session === null ? null : world.server.userOf(session.access);
}

async function stuckOn(world: World, page: string) {
  const { browser, left } = world.tab(page);
  const boot = await settleAddress(SERVER, browser);
  expect(boot?.view).toEqual({ kind: "unreachable" });
  return { boot, left };
}

describe("à l'arrivée, le serveur n'a pas dit où est la partie", () => {
  it("réponse perdue à l'arrivée : rien ne s'ouvre tant que le serveur n'a pas dit où est la partie", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.server.state.loseNextReply = true;
    const { boot, left } = await stuckOn(world, arrival);
    expect(arrival).toContain(readArrival(world.storageOf(NEW))?.code);
    void boot?.retry();
    expect(await left).toEqual({ kind: "reloaded" });
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("le compte d'arrivée est refusé : le jeu s'ouvre et le dit, sans boucle", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    const refused = JSON.stringify({ access: "X", refresh: "inconnu" });
    world.storageOf(NEW).setItem(SESSION_KEY, refused);
    expect(await world.visit(arrival)).toEqual({ kind: "opened", boot: null });
    expect(world.storageOf(NEW).getItem(SESSION_KEY)).toBe(refused);
    expect(world.storageOf(NEW).getItem(ARRIVAL_KEY)).toBe("");
    world.advance(6 * MINUTE);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("un code renvoyé dont la réponse se perd : la visite suivante attend encore la partie", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    const returned = await returnedFrom(world);
    world.server.state.loseNextReply = true;
    await stuckOn(world, returned);
    world.server.state.down = true;
    await stuckOn(world, `https://${NEW}/`);
    world.server.state.down = false;
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("un code renvoyé que cet appareil n'attend plus : réessayer le représente sans recharger", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    world.storageOf(NEW).clear();
    const returned = await returnedFrom(world);
    world.server.state.down = true;
    const { boot, left } = await stuckOn(world, returned);
    expect(await boot?.retry()).toEqual({ kind: "unreachable" });
    world.server.state.down = false;
    void boot?.retry();
    const back = urlAfter(await left);
    expect(back).toContain(`https://${OLD}/#demenagement-annule=`);
    expect(viewOf(await world.visit(back))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
  });

  it("un code renvoyé déjà pris : réessayer ouvre le jeu sur la partie, en rechargeant", async () => {
    const { world, me } = withGame();
    await world.travel(`https://${OLD}/`);
    const returned = await returnedFrom(world);
    world.server.state.down = true;
    const { boot, left } = await stuckOn(world, returned);
    world.server.state.down = false;
    void boot?.retry();
    expect(await left).toEqual({ kind: "reloaded" });
    expect(await world.visit(`https://${NEW}/`)).toEqual({ kind: "opened", boot: null });
    expect(playerAt(world, NEW)).toBe(me);
  });
});
