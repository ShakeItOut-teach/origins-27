import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { calmMoment, waitCalm, watchHand } from "./screenBusy";

const FREE = { touching: false, guided: false, arriving: false, news: false };

function screen(present: readonly string[] = [], hidden = false, focus: string | null = null) {
  const found = (selector: string): boolean =>
    selector.split(",").some((one) => present.includes(one.trim()));
  return {
    hidden,
    querySelector: (selector: string) => (found(selector) ? ({} as Element) : null),
    activeElement:
      focus === null
        ? null
        : { matches: (selector: string) => selector.split(", ").includes(focus) },
  };
}

describe("le moment calme : quand le jeu peut emmener le joueur (ADR 0239)", () => {
  it("rien d'ouvert, rien en main, rien en cours : le moment est calme", () => {
    expect(calmMoment(screen(), FREE)).toBe(true);
    expect(calmMoment(screen([], false, "button"), FREE)).toBe(true);
  });

  it("une page cachée n'est jamais calme", () => {
    expect(calmMoment(screen([], true), FREE)).toBe(false);
  });

  it("un doigt posé, un guide, une arrivée ou des nouvelles font attendre", () => {
    for (const one of ["touching", "guided", "arriving", "news"] as const)
      expect(calmMoment(screen(), { ...FREE, [one]: true }), one).toBe(false);
  });

  it("une fenêtre, une fiche, un menu, un bandeau ou une carte du guide font attendre", () => {
    for (const one of [
      ".veil",
      '[role="dialog"]',
      '[role="alertdialog"]',
      '[role="menu"]',
      "[data-sheet-wait]",
      ".loss",
      "[data-tuto-know]",
    ])
      expect(calmMoment(screen([one]), FREE), one).toBe(false);
  });

  it("une frappe en direct, un choix pas envoyé ou une aide dépliée font attendre", () => {
    for (const one of [".strike", "[data-draft]", '[aria-expanded="true"]:not([hidden] *)'])
      expect(calmMoment(screen([one]), FREE), one).toBe(false);
  });

  it("une aide restée dépliée sous une page cachée ne fait pas attendre", () => {
    const page = (isUnderHidden: boolean) => ({
      ...screen(),
      querySelector: (selector: string) =>
        selector.split(", ").some((one) => {
          const [help, sparesHidden] = one.split(":not([hidden] *)");
          return help === '[aria-expanded="true"]' && !(isUnderHidden && sparesHidden === "");
        })
          ? ({} as Element)
          : null,
    });
    expect(calmMoment(page(false), FREE)).toBe(false);
    expect(calmMoment(page(true), FREE)).toBe(true);
  });

  it("une saisie fait attendre : texte, liste ou curseur sous le focus", () => {
    for (const one of ["input", "textarea", "select", "[contenteditable]"])
      expect(calmMoment(screen([], false, one), FREE), one).toBe(false);
  });
});

function touch(type: string, change: Record<string, unknown>): Event {
  return Object.assign(new Event(type), change);
}

describe("la main du joueur", () => {
  it("un doigt ou un bouton de souris posé, puis levé", () => {
    const page = new EventTarget();
    const hand = watchHand(page);
    expect(hand.touching()).toBe(false);
    page.dispatchEvent(touch("pointerdown", { pointerId: 1, buttons: 1 }));
    page.dispatchEvent(touch("pointermove", { pointerId: 1, buttons: 1 }));
    expect(hand.touching()).toBe(true);
    page.dispatchEvent(touch("pointerup", { pointerId: 1, buttons: 0 }));
    expect(hand.touching()).toBe(false);
  });

  it("un doigt qui fait défiler reste posé jusqu'à ce qu'il se lève", () => {
    const page = new EventTarget();
    const hand = watchHand(page);
    page.dispatchEvent(touch("pointerdown", { pointerId: 2, buttons: 1 }));
    page.dispatchEvent(touch("touchstart", { touches: [{}] }));
    page.dispatchEvent(touch("pointercancel", { pointerId: 2, buttons: 0 }));
    expect(hand.touching()).toBe(true);
    page.dispatchEvent(touch("touchend", { touches: [] }));
    expect(hand.touching()).toBe(false);
  });

  it("levé sur un élément qui a disparu, ou hors de la fenêtre : la main est quand même libre", () => {
    const page = new EventTarget();
    const hand = watchHand(page);
    page.dispatchEvent(touch("pointerdown", { pointerId: 3, buttons: 1 }));
    page.dispatchEvent(touch("touchstart", { touches: [{}] }));
    page.dispatchEvent(touch("pointerup", { pointerId: 3, buttons: 0 }));
    expect(hand.touching()).toBe(false);
    page.dispatchEvent(touch("pointerdown", { pointerId: 1, buttons: 1 }));
    page.dispatchEvent(touch("pointermove", { pointerId: 1, buttons: 0 }));
    expect(hand.touching()).toBe(false);
  });

  it("arrêtée, elle n'écoute plus rien", () => {
    const page = new EventTarget();
    const hand = watchHand(page);
    const moved = vi.fn();
    const forget = hand.onMove(moved);
    page.dispatchEvent(new Event("scroll"));
    expect(moved).toHaveBeenCalledTimes(1);
    forget();
    page.dispatchEvent(new Event("scroll"));
    expect(moved).toHaveBeenCalledTimes(1);
    hand.stop();
    page.dispatchEvent(touch("pointerdown", { pointerId: 1, buttons: 1 }));
    expect(hand.touching()).toBe(false);
  });
});

describe("attendre le moment calme", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function wait(calm = { now: true }) {
    const page = new EventTarget();
    const arrive = vi.fn();
    const stop = waitCalm(watchHand(page), 1000, () => calm.now, arrive);
    return { page, arrive, stop, calm };
  }

  it("la main au repos le temps d'une lecture, le joueur part, une seule fois", () => {
    const { arrive } = wait();
    vi.advanceTimersByTime(999);
    expect(arrive).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(arrive).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    expect(arrive).toHaveBeenCalledTimes(1);
  });

  it("chaque geste relance l'attente : on ne change pas de page sous un doigt qui joue", () => {
    const { page, arrive } = wait();
    const gestures = ["pointerdown", "touchmove", "keydown", "wheel", "scroll", "pointermove"];
    for (const name of [...gestures, "popstate"]) {
      vi.advanceTimersByTime(900);
      page.dispatchEvent(new Event(name));
    }
    vi.advanceTimersByTime(900);
    expect(arrive).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(arrive).toHaveBeenCalledTimes(1);
  });

  it("occupé, il attend aussi longtemps qu'il faut, puis part", () => {
    const { arrive, calm } = wait({ now: false });
    vi.advanceTimersByTime(60_000);
    expect(arrive).not.toHaveBeenCalled();
    calm.now = true;
    vi.advanceTimersByTime(1000);
    expect(arrive).toHaveBeenCalledTimes(1);
  });

  it("arrêtée, l'attente ne mène plus nulle part", () => {
    const { page, arrive, stop } = wait();
    stop();
    page.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(5000);
    expect(arrive).not.toHaveBeenCalled();
  });
});
