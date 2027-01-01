import { applyOrder, createPlayer, drawQuests } from "@o27/core";
import type { Construction, OrderResult, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { revealsOf } from "./heroReveal";
import { takeQuest } from "./questChest";

const born = createPlayer(7, 0, 1000);
const base = {
  ...born,
  tier: 8,
  organelles: { ...born.organelles, symbiosome: 1 },
  heroes: { ...born.heroes, chests: 0, arrival: 0 },
};
const drawn = drawQuests(base, 0);

function finished(which: (challenge: boolean, index: number) => boolean): PlayerState {
  const items = drawn.items.map((quest, index) =>
    which(quest.challenge, index) ? { ...quest, progress: quest.target } : quest,
  );
  return { ...base, quests: { ...drawn, items } };
}

function desk(from: PlayerState, refuse: (order: Order) => boolean = () => false, later = 0) {
  const sent: Order[] = [];
  const box = { state: from };
  const linked: Order[] = [];
  const send = (order: Order, onlyAfter = false): OrderResult => {
    sent.push(order);
    if (onlyAfter) linked.push(order);
    if (refuse(order)) return { ok: false, error: "locked" };
    const result = applyOrder(box.state, order, from.now + later);
    if (result.ok) box.state = result.state;
    return result;
  };
  return { sent, linked, box, send };
}
const tasks = drawn.items.flatMap((quest, index) => (quest.challenge ? [] : [index]));
const challenge = drawn.items.findIndex((quest) => quest.challenge);
const first = tasks[0] ?? -1;

describe("toucher le coffre d'une quête l'ouvre pour de bon (ADR 0177)", () => {
  it("les ressources, puis son coffre de héros, dans le même toucher : rien n'attend plus", () => {
    const { sent, linked, box, send } = desk(finished((_, index) => index === first));
    const before = box.state;
    const { loot, opened } = takeQuest(send, first);
    expect(loot).not.toBeNull();
    expect(revealsOf(opened, before)).toHaveLength(1);
    expect(sent.map((order) => order.type)).toEqual(["claimQuest", "openHeroChest"]);
    expect(linked.map((order) => order.type)).toEqual(["openHeroChest"]);
    expect(box.state.heroes.chests).toBe(0);
  });

  it("les coffres déjà en attente restent rangés : seul celui de la quête s'ouvre", () => {
    const ready = finished((_, index) => index === first);
    const { box, send } = desk({ ...ready, heroes: { ...ready.heroes, chests: 3 } });
    const before = box.state;
    expect(revealsOf(takeQuest(send, first).opened, before)).toHaveLength(1);
    expect(box.state.heroes.chests).toBe(3);
  });

  it("tant qu'il reste des coffres d'arrivée, la quête n'en ouvre aucun : le sien attend", () => {
    const ready = finished((_, index) => index === first);
    const { sent, box, send } = desk({
      ...ready,
      heroes: { ...ready.heroes, chests: 4, arrival: 4 },
    });
    const { loot, opened } = takeQuest(send, first);
    expect(loot).not.toBeNull();
    expect(opened).toEqual([]);
    expect(sent.map((order) => order.type)).toEqual(["claimQuest"]);
    expect(box.state.heroes).toMatchObject({ chests: 5, arrival: 4 });
  });

  it("un niveau du Noyau fini au même instant : seul le coffre de la quête s'ouvre", () => {
    const ready = finished((_, index) => index === first);
    const nucleus = ready.organelles.nucleus + 1;
    const construction: Construction = {
      organelle: "nucleus",
      toLevel: nucleus,
      endsAt: ready.now + 1,
      durationMs: 1,
      helped: false,
    };
    const { sent, box, send } = desk({ ...ready, construction }, () => false, 1000);
    const before = box.state;
    const { opened } = takeQuest(send, first);
    expect(box.state.organelles.nucleus).toBe(nucleus);
    expect(sent.at(-1)).toEqual({ type: "openHeroChest", count: 1 });
    expect(revealsOf(opened, before)).toHaveLength(1);
    expect(box.state.heroes.chests).toBe(HEROES.nucleusChests);
  });

  it("la dernière des quêtes ouvre aussi le coffre de plus", () => {
    const { box, send } = desk(finished((isChallenge) => !isChallenge));
    const counts = tasks.map((index) => {
      const before = box.state;
      return revealsOf(takeQuest(send, index).opened, before).length;
    });
    expect(counts).toEqual([...tasks.slice(1).map(() => 1), 2]);
    expect(box.state.heroes.chests).toBe(0);
  });

  it("le défi ne donne que des ressources : aucun coffre de héros ne s'ouvre", () => {
    const { sent, send } = desk(finished((isChallenge) => isChallenge));
    const { loot, opened } = takeQuest(send, challenge);
    expect(loot).not.toBeNull();
    expect(opened).toEqual([]);
    expect(sent.map((order) => order.type)).toEqual(["claimQuest"]);
  });

  it("un double toucher ne prend ni n'ouvre rien de plus", () => {
    const { sent, box, send } = desk(finished((_, index) => index === first));
    takeQuest(send, first);
    const after = box.state;
    expect(takeQuest(send, first)).toEqual({ loot: null, opened: [] });
    expect(box.state).toBe(after);
    expect(sent).toHaveLength(3);
  });

  it("l'ouverture refusée : les ressources sont prises et le coffre attend, rien n'est perdu", () => {
    const { box, send } = desk(
      finished((_, index) => index === first),
      (order) => order.type === "openHeroChest",
    );
    const { loot, opened } = takeQuest(send, first);
    expect(loot).not.toBeNull();
    expect(opened).toEqual([]);
    expect(box.state.heroes.chests).toBe(1);
  });
});
