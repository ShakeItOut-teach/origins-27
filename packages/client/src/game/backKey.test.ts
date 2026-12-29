import { describe, expect, it, vi } from "vitest";
import { backDepth } from "./backKey";
import type { BackWay } from "./backKey";
import { HOME, phone } from "./backKey.fixture";
import { trailAfter } from "./backTrail";
import { pagesAfter } from "./usePlace";

function windowOf(key: ReturnType<typeof phone>["key"], steps = 1, isPage = false) {
  const release = { now: (): void => undefined };
  const leave = vi.fn(() => {
    release.now();
  });
  const way: BackWay = { leave: () => leave, steps: () => steps, isPage };
  release.now = key.hold(way);
  return { leave, close: release.now };
}

describe("le retour du téléphone, un pas à la fois", () => {
  it("ferme ce qui est ouvert, le dernier ouvert d'abord, puis prévient, puis sort", () => {
    const { key, touch, back, out, step } = phone();
    touch();
    const sheet = windowOf(key);
    touch();
    const legend = windowOf(key);
    back();
    expect([legend.leave.mock.calls.length, sheet.leave.mock.calls.length]).toEqual([1, 0]);
    back();
    expect(sheet.leave).toHaveBeenCalledOnce();
    expect(key.isLast()).toBe(false);
    back();
    expect([key.isLast(), out()]).toEqual([true, false]);
    back();
    expect(out()).toBe(true);
    expect(step).toHaveBeenCalledTimes(2);
  });

  it("n'ajoute jamais d'entrée sans un toucher neuf : le navigateur la sauterait", () => {
    const { key, touch, back, stack } = phone();
    windowOf(key);
    expect(stack).toHaveLength(1);
    touch();
    const before = stack.length;
    back();
    windowOf(key);
    windowOf(key);
    expect(stack).toHaveLength(before);
  });

  it("Échap, Alt+Gauche ou le bouton « page précédente » de la souris n'ajoutent rien", () => {
    const { tell, stack } = phone();
    tell("keydown", { key: "Escape" });
    tell("keydown", { key: "Alt", altKey: true });
    tell("keydown", { key: "ArrowLeft", altKey: true });
    tell("keydown", { key: "[", metaKey: true });
    tell("pointerup", { button: 3 });
    expect(stack).toHaveLength(1);
    tell("keydown", { key: "a" });
    expect(stack.length).toBeGreaterThan(1);
  });

  it("une fenêtre fermée par sa croix ne laisse pas un retour de trop", () => {
    const { key, touch, back, out } = phone();
    touch();
    windowOf(key).close();
    touch();
    back();
    expect(key.isLast()).toBe(true);
    back();
    expect(out()).toBe(true);
  });

  it("une page intérieure passe après toute fenêtre, même ouverte avant elle", () => {
    const { key, touch, back } = phone();
    touch();
    const sheet = windowOf(key);
    const page = windowOf(key, 1, true);
    back();
    expect([sheet.leave.mock.calls.length, page.leave.mock.calls.length]).toEqual([1, 0]);
    back();
    expect(page.leave).toHaveBeenCalledOnce();
  });

  it("une attente ne se ferme pas et n'enferme pas : le retour prévient, le suivant sort", () => {
    const { key, touch, back, out } = phone();
    touch();
    key.hold({ leave: () => undefined, steps: () => 1, isPage: false });
    back();
    expect([key.isLast(), out()]).toEqual([true, false]);
    back();
    expect(out()).toBe(true);
  });

  it("un toucher après la phrase l'efface et rend tous les retours", () => {
    const { key, touch, back, out } = phone();
    touch();
    back();
    expect(key.isLast()).toBe(true);
    touch();
    expect(key.isLast()).toBe(false);
    const sheet = windowOf(key);
    back();
    expect(sheet.leave).toHaveBeenCalledOnce();
    back();
    expect([key.isLast(), out()]).toEqual([true, false]);
  });

  it("deux retours très vite font deux pas, jamais trois", () => {
    const { key, touch, back, settle, out } = phone();
    touch();
    const sheet = windowOf(key);
    touch();
    back(false);
    back(false);
    settle();
    expect(sheet.leave).toHaveBeenCalledOnce();
    expect([key.isLast(), out()]).toEqual([true, false]);
  });

  it("un menu que le début du glissé a déjà fermé compte pour ce pas", () => {
    const { key, touch, tell, back } = phone();
    touch();
    const sheet = windowOf(key);
    const menu = windowOf(key);
    tell("pointerdown");
    menu.close();
    back();
    expect(sheet.leave).not.toHaveBeenCalled();
    back();
    expect(sheet.leave).toHaveBeenCalledOnce();
  });

  it("une page rechargée réemploie les entrées déjà posées, sans rester enfermée", () => {
    const { key, back, out } = phone([
      { state: "o27-back:1", href: HOME },
      { state: "o27-back:2", href: HOME },
    ]);
    back();
    expect([key.isLast(), out()]).toEqual([true, false]);
    back();
    expect(out()).toBe(true);
  });

  it("« page suivante » ne ferme rien et efface la phrase", () => {
    const { key, touch, back, forward } = phone();
    touch();
    back();
    const sheet = windowOf(key);
    forward();
    expect(sheet.leave).not.toHaveBeenCalled();
    expect(key.isLast()).toBe(false);
  });

  it("l'adresse nettoyée le reste quand on revient en arrière : un lien lu ne se rouvre pas", () => {
    const { key, touch, back, stack, depth } = phone();
    stack[0] = { state: null, href: `${HOME}?code=lu` };
    touch();
    const top = stack[depth()];
    if (top !== undefined) top.href = HOME;
    key.keepAddress();
    back();
    expect(depth()).toBe(0);
    expect(stack[0]).toEqual({ state: null, href: HOME });
  });

  it("là où le retour ne quitte rien, la phrase ne se dit pas", () => {
    const { key, touch, back } = phone([], false);
    touch();
    back();
    expect(key.isLast()).toBe(false);
  });

  it("lit la marque d'avant comme une entrée, et rien d'autre", () => {
    expect(["o27-back", "o27-back:4", null, "autre", { n: 1 }].map(backDepth)).toEqual([
      1, 4, 0, 0, 0,
    ]);
  });
});

describe("la trace des pages", () => {
  it("chaque page une seule fois : y revenir raccourcit la trace", () => {
    expect(trailAfter([], "a", "b")).toEqual(["a"]);
    expect(trailAfter(["a"], "b", "c")).toEqual(["a", "b"]);
    expect(trailAfter(["a", "b"], "c", "a")).toEqual([]);
    expect(trailAfter(["a"], "b", "b")).toEqual(["a"]);
  });

  it("changer d'onglet la vide : le retour va à la Cellule", () => {
    const quests = { tab: "alliance", rubric: "news" } as const;
    const chat = { tab: "alliance", rubric: "chat" } as const;
    const map = { tab: "map", rubric: "chart" } as const;
    expect(pagesAfter([], quests, chat)).toEqual([quests]);
    expect(pagesAfter([quests], chat, map)).toEqual([]);
    expect(pagesAfter([], { tab: "cell", rubric: null }, map)).toEqual([]);
  });
});
