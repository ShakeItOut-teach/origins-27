import { describe, expect, it } from "vitest";
import { NOTIFY, NOTIFY_KINDS, NOTIFY_UNLOCK, PUSH_HOSTS, UNLOCKS, en, fr } from "./index";

describe("les notifications (QV-20)", () => {
  it("chaque sorte est ouverte par un élément de la table de déblocage", () => {
    const elements = new Set(UNLOCKS.flatMap((unlock) => unlock.ui));
    for (const kind of NOTIFY_KINDS) expect(elements.has(NOTIFY_UNLOCK[kind])).toBe(true);
  });

  it("chaque sorte a son nom à l'écran et son message, en français et en anglais", () => {
    for (const kind of NOTIFY_KINDS) {
      for (const texts of [fr, en] as const) {
        expect(texts[`notify.kind.${kind}`].length).toBeGreaterThan(0);
        expect(texts[`push.${kind}.title`].length).toBeGreaterThan(0);
        expect(texts[`push.${kind}.body`].length).toBeGreaterThan(0);
      }
    }
  });

  it("un message en retard s'efface avant que le service d'envoi ne le jette", () => {
    expect(NOTIFY.lateMinutes * 60).toBeLessThanOrEqual(NOTIFY.ttlSeconds);
  });

  it("un passage de pousser finit avant que la tâche cesse de l'attendre (60 s)", () => {
    expect(NOTIFY.roundsBudgetMs + NOTIFY.sendTimeoutMs).toBeLessThan(60_000);
  });

  it("le bouclier n'est jamais écrit en dur : son délai vient de NOTIFY", () => {
    for (const texts of [fr, en] as const) {
      expect(texts["notify.kind.shield"]).toContain("{minutes}");
      expect(texts["push.shield.body"]).toContain("{minutes}");
    }
  });

  it("les services d'envoi sont des noms de domaine, sans adresse ni chemin", () => {
    for (const host of PUSH_HOSTS) expect(host).toMatch(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
  });
});
