import { createPlayer } from "@o27/core";
import { describe, expect, it, vi } from "vitest";
import { GUIDE_KEY, createGuideDesk, isSuggested } from "./guideDesk";
import { GUIDE_STEPS, guideStep } from "./guideSteps";

function shelf(first?: string) {
  const kept = new Map(first === undefined ? [] : [[GUIDE_KEY, first]]);
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
}

describe("recharger reprend à la bonne étape (ADR 0279)", () => {
  it("le guide commencé et les étapes vues reviennent", () => {
    const store = shelf();
    const desk = createGuideDesk(store);
    desk.begin();
    desk.see("names");
    desk.see("names");
    const again = createGuideDesk(store).get();
    expect(again.on).toBe(true);
    expect([...again.seen]).toEqual(["names"]);
  });

  it("l'étape se lit dans la partie, pas dans un compteur : la même avant et après", () => {
    const store = shelf();
    const desk = createGuideDesk(store);
    desk.begin();
    const born = createPlayer(7, 0, 1_000);
    const organelles = { ...born.organelles, mitochondrion: 1, ribosome: 1 };
    const state = { ...born, tier: 1, organelles };
    const at = (seen: ReadonlySet<string>) =>
      guideStep({ state, seen, scene: false, late: false })?.id;
    expect(at(desk.get().seen)).toBe("names");
    desk.see("names");
    expect(at(desk.get().seen)).toBe("nucleus-start");
    expect(at(createGuideDesk(store).get().seen)).toBe("nucleus-start");
  });
});

describe("le guide fini ou refusé ne revient pas (ADR 0279)", () => {
  it("arrêté, il le reste au rechargement", () => {
    const store = shelf();
    const desk = createGuideDesk(store);
    const told = vi.fn();
    desk.subscribe(told);
    desk.begin();
    desk.stop();
    expect(told).toHaveBeenCalledTimes(2);
    expect(createGuideDesk(store).get().on).toBe(false);
  });

  it("sans souvenir, abîmé ou sans rangement, personne n'est guidé de force", () => {
    for (const saved of [undefined, "{", "[]", '{"on":1}', '{"seen":["names"]}']) {
      expect(createGuideDesk(shelf(saved)).get().on).toBe(false);
    }
    expect(createGuideDesk(null).get().on).toBe(false);
    const odd = createGuideDesk(shelf('{"on":true,"seen":["names",3,null]}')).get();
    expect([...odd.seen]).toEqual(["names"]);
  });

  it("une étape vue hors du guide ne s'écrit pas", () => {
    const store = shelf();
    createGuideDesk(store).see("names");
    expect(store.getItem(GUIDE_KEY)).toBeNull();
  });

  it("chaque étape a son nom à elle", () => {
    const ids = GUIDE_STEPS.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("le prochain chantier, pendant le guide (ADR 0283)", () => {
  it("ne se propose que si l'étape demande ce bâtiment ; hors du guide, toujours", () => {
    const desk = createGuideDesk(shelf());
    expect(isSuggested(desk.get(), "vacuole")).toBe(true);
    desk.begin();
    expect(isSuggested(desk.get(), "vacuole")).toBe(false);
    desk.show([], false, "ribosome");
    expect(isSuggested(desk.get(), "ribosome")).toBe(true);
    expect(isSuggested(desk.get(), "vacuole")).toBe(false);
    desk.show([], false, null);
    expect(isSuggested(desk.get(), "ribosome")).toBe(false);
    desk.stop();
    expect(isSuggested(desk.get(), "vacuole")).toBe(true);
  });

  it("seules les étapes qui lancent un chantier nomment un bâtiment", () => {
    const named = GUIDE_STEPS.flatMap((step) => (step.builds === undefined ? [] : [step.id]));
    expect(named).toEqual(
      ["mitochondrion", "ribosome", "nucleus", "nursery", "symbiosome"].map((id) => `${id}-start`),
    );
  });
});
