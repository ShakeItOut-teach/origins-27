import { createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, WaterId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createStore } from "./store";
import type { Remote } from "./store";

const BORN: PlayerState = { ...createPlayer(1, 0, 0), apexTitle: "none" };
const OWNED = { "heros-ammonite": { level: 1, stars: 1, experience: 0 } } as const;
const MINE: PlayerState = { ...BORN, heroes: { ...BORN.heroes, owned: OWNED } };

const wear = (water: WaterId): Order => ({
  type: "choosePortrait",
  figure: "cell",
  water,
  outline: "cilia",
});

const settle = () => new Promise((done) => setTimeout(done, 0));

function play() {
  const answers: ((refused: boolean, code?: string) => void)[] = [];
  const remote: Remote = {
    fetchState: () => Promise.reject(new Error("pas de visite")),
    sendOrder: () =>
      new Promise((answer) => {
        answers.push((refused, code) => {
          answer({ state: BORN, refused, code });
        });
      }),
  };
  let made = 0;
  const store = createStore({
    clock: () => 0,
    storage: { getItem: () => serializeState(MINE), setItem: () => undefined },
    newSeed: () => 1,
    newId: () => `o-${String(made++)}`,
    remote,
  });
  const heard: [string, number][] = [];
  const listen = () =>
    store.onRefused("choosePortrait", (order) => {
      heard.push([order.water, Object.keys(store.getState().heroes.owned).length]);
    });
  const reply = async (refused: boolean, code?: string): Promise<void> => {
    answers.shift()?.(refused, code);
    await settle();
  };
  return { store, heard, listen, reply };
}

describe("un ordre refusé par le serveur (ADR 0191)", () => {
  it("il est dit après que l'état du serveur a été repris", async () => {
    const { store, heard, listen, reply } = play();
    listen();
    store.send(wear("cobalt"));
    await reply(true);
    expect(heard).toEqual([["cobalt", 0]]);
    expect(store.getState().portrait).toBeNull();
  });

  it("le code du serveur arrive jusqu'à l'écran ; sans code, l'écran le sait", async () => {
    const { store, reply } = play();
    const codes: (string | null)[] = [];
    store.onRefused("choosePortrait", (_order, code) => {
      codes.push(code);
    });
    store.send(wear("cobalt"));
    await reply(true, "insufficient");
    store.send(wear("madder"));
    await reply(true);
    expect(codes).toEqual(["insufficient", null]);
  });

  it("un choix plus récent, accepté, le remplace : rien n'est dit", async () => {
    const { store, heard, listen, reply } = play();
    listen();
    store.send(wear("cobalt"));
    store.send(wear("madder"));
    await reply(true);
    await reply(false);
    expect(heard).toEqual([]);
  });

  it("un ordre d'une autre sorte attend encore : le refus se dit une fois l'état repris", async () => {
    const { store, heard, listen, reply } = play();
    listen();
    store.send(wear("cobalt"));
    store.send({ type: "choosePigment", pigment: "cobalt" });
    await reply(true);
    expect(heard).toEqual([]);
    await reply(false);
    expect(heard).toEqual([["cobalt", 0]]);
  });

  it("refusé quand personne n'écoute, il se dit une fois, à la réouverture", async () => {
    const { store, heard, listen, reply } = play();
    const leave = listen();
    store.send(wear("cobalt"));
    leave();
    await reply(true);
    expect(heard).toEqual([]);
    listen();
    expect(heard).toEqual([["cobalt", 0]]);
    listen();
    expect(heard).toHaveLength(1);
  });

  it("un écran qui écoute un autre ordre ne l'emporte pas : le refus attend le sien", async () => {
    const { store, heard, listen, reply } = play();
    const others: string[] = [];
    store.onRefused("descend", ({ type }) => {
      others.push(type);
    });
    store.send(wear("cobalt"));
    await reply(true);
    expect(others).toEqual([]);
    listen();
    expect(heard).toEqual([["cobalt", 0]]);
  });

  it("tant qu'un ordre attend sa réponse, le magasin n'est pas à jour", async () => {
    const { store, reply } = play();
    expect(store.isSettled()).toBe(true);
    store.send(wear("cobalt"));
    store.send({ type: "choosePigment", pigment: "cobalt" });
    await reply(false);
    expect(store.isSettled()).toBe(false);
    await reply(true);
    expect(store.isSettled()).toBe(true);
  });

  it("rouvrir pendant qu'un ordre attend ne dit rien d'avance", async () => {
    const { store, heard, listen, reply } = play();
    store.send(wear("cobalt"));
    await reply(true);
    store.send(wear("madder"));
    listen();
    expect(heard).toEqual([]);
    await reply(false);
    expect(heard).toEqual([]);
  });
});
