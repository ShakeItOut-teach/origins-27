import { describe, expect, it, vi } from "vitest";
import { backDepth, canQuit } from "./backKey";
import type { BackWay } from "./backKey";
import { HOME, phone } from "./backKey.fixture";
import { trailAfter } from "./backTrail";
import { pagesAfter } from "./usePlace";

function windowOf(
  key: ReturnType<typeof phone>["key"],
  steps = 1,
  isPage = false,
  isFront = false,
) {
  const release = { now: (): void => undefined };
  const leave = vi.fn(() => {
    release.now();
  });
  const way: BackWay = { leave: () => leave, steps: () => steps, isPage, isFront };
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

  function menuOverSheet() {
    const device = phone();
    device.touch();
    const sheet = windowOf(device.key);
    const menu = windowOf(device.key);
    device.tell("pointerdown");
    menu.close();
    device.tell("pointercancel");
    return { ...device, sheet };
  }

  it("un défilement qui a fermé un menu ne mange pas le retour suivant", () => {
    const { tell, page, back, sheet } = menuOverSheet();
    tell("touchend");
    page.now += 5_000;
    back();
    expect(sheet.leave).toHaveBeenCalledOnce();
  });

  it("le glissé que le téléphone prend ne ferme que le menu", () => {
    const { tell, page, back, sheet } = menuOverSheet();
    tell("touchcancel");
    page.now += 3_000;
    back();
    expect(sheet.leave).not.toHaveBeenCalled();
  });

  it("une fenêtre de devant passe avant ce qui s'inscrit après elle, dessous", () => {
    const closable = phone();
    closable.touch();
    const front = windowOf(closable.key, 1, false, true);
    closable.key.hold({ leave: () => undefined, steps: () => 1, isPage: false });
    closable.back();
    expect(front.leave).toHaveBeenCalledOnce();
    expect(closable.key.isLast()).toBe(false);

    const mustRead = phone();
    mustRead.touch();
    mustRead.key.hold({ leave: () => undefined, steps: () => 1, isPage: false, isFront: true });
    const under = windowOf(mustRead.key);
    mustRead.back();
    expect(under.leave).not.toHaveBeenCalled();
    expect(mustRead.key.isLast()).toBe(true);
  });

  it("fermer une fiche par le retour laisse la page où on lisait", () => {
    const { key, touch, back, page } = phone();
    touch();
    page.height = 1_500;
    touch();
    windowOf(key);
    back();
    expect(page.height).toBe(1_500);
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

  it("première page de l'onglet : elle le reste après un retour et un rechargement", () => {
    const reopened = ({ stack, depth }: ReturnType<typeof phone>, agent: string): boolean => {
      const entry = stack[depth()];
      if (entry === undefined) throw new Error("entrée attendue");
      const history = {
        ...{ state: entry.state, length: stack.length },
        replaceState: (state: unknown) => {
          entry.state = state;
        },
      };
      return canQuit(history, agent);
    };
    const first = phone([], false);
    expect(reopened(first, "iPhone")).toBe(false);
    expect(reopened(first, "Android")).toBe(true);
    first.touch();
    const sheet = windowOf(first.key);
    first.back();
    expect(sheet.leave).toHaveBeenCalledOnce();
    expect(first.depth()).toBeGreaterThan(0);
    expect(reopened(first, "iPhone")).toBe(false);
    first.back();
    expect(first.depth()).toBe(0);
    expect(reopened(first, "iPhone")).toBe(false);
    expect(reopened(first, "Android")).toBe(true);

    const second = phone([{ state: null, href: HOME }]);
    expect(reopened(second, "iPhone")).toBe(true);
    second.touch();
    second.back();
    expect(reopened(second, "iPhone")).toBe(true);
  });

  it("lit la marque d'avant comme une entrée, et rien d'autre", () => {
    const marks = ["o27-back", "o27-back:4", "o27-back:4:first", null, "autre", { n: 1 }];
    expect(marks.map(backDepth)).toEqual([1, 4, 4, 0, 0, 0]);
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
