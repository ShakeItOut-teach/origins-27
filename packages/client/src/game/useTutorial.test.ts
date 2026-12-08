import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TUTORIALS_KEY, startTutorial } from "./tutorial";
import { translate } from "./text";
import { openSession } from "./tutorialRun";
import { useTutorial } from "./useTutorial";
import type { TutorialInput, TutorialView } from "./useTutorial";
import { TutorialLayer } from "../ui/TutorialLayer";

/**
 * Les tutos à l'écran : le hook lit la mémoire de l'appareil au premier rendu, sans rien
 * commencer avant que l'écran soit là ; la couche affiche le bandeau, l'anneau et « À savoir ».
 */
function shelf(saved: string | null): Pick<Storage, "getItem" | "setItem"> {
  const data = new Map<string, string>();
  if (saved !== null) data.set(TUTORIALS_KEY, saved);
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const input: TutorialInput = {
  state: createPlayer(7, 0, 1000),
  store: { send: () => ({ ok: false, error: "locked" }), isReady: () => true },
  here: { tab: "cell", rubric: null },
  tabs: { tier: 0, inAlliance: false },
  free: true,
  choosing: false,
};

function seen(saved: string | null): TutorialView | null {
  vi.stubGlobal("window", { localStorage: shelf(saved), innerWidth: 375 });
  let view: TutorialView | null = null;
  const Probe = () => {
    view = useTutorial(input);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return view;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const t = (key: Parameters<typeof translate>[1]) => translate("fr", key, true);

describe("le hook des tutos", () => {
  it("au premier rendu : la mémoire de l'appareil, rien de commencé, ni bandeau ni anneau", () => {
    const view = seen(JSON.stringify({ done: ["Harvest"], skipped: ["Build"] }));
    expect(view?.session.memory.done.has("Harvest")).toBe(true);
    expect(view?.session.memory.skipped.has("Build")).toBe(true);
    expect(view?.session.running).toBeNull();
    expect(view?.band).toBeNull();
    expect(view?.ring).toBeNull();
  });

  it("une mémoire abîmée ne casse rien", () => {
    expect(seen("{pas du json")?.session.running).toBeNull();
  });
});

describe("la couche des tutos", () => {
  const idle = openSession({ done: new Set(), skipped: new Set() }, 0);
  const view = (over: Partial<TutorialView>): TutorialView => ({
    session: idle,
    band: null,
    ring: null,
    skip: () => undefined,
    skipAll: null,
    gotIt: () => undefined,
    start: () => undefined,
    helpOpened: () => undefined,
    reward: null,
    ...over,
  });

  it("rien quand aucun tuto ne tourne", () => {
    expect(renderToStaticMarkup(createElement(TutorialLayer, { t, view: view({}) }))).toBe("");
  });

  it("le bandeau : chapitre, gestes, objectif, « Passer »", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, {
        t,
        view: view({
          session: { ...idle, running: startTutorial("Build", 0) },
          band: { id: "Build", chapter: 1, done: 1, total: 3, taps: null },
        }),
      }),
    );
    expect(html).toContain('data-testid="tuto-band"');
    expect(html).toContain("II");
    expect(html).toContain(t("tuto.markDone") + t("tuto.markLeft") + t("tuto.markLeft"));
    expect(html).toContain(t("tuto.Build.goal"));
    expect(html).toContain('data-testid="tuto-skip"');
    expect(html).not.toContain('data-testid="tuto-skip-all"');
  });

  it("« J'ai déjà joué » à côté de « Passer », pendant un tuto vu une saison d'avant (QV-19)", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, {
        t,
        view: view({
          session: { ...idle, running: startTutorial("Build", 0) },
          band: { id: "Build", chapter: 1, done: 0, total: 3, taps: null },
          skipAll: () => undefined,
        }),
      }),
    );
    expect(html).toContain('data-testid="tuto-skip-all"');
    const escaped = (text: string): string => text.replaceAll("'", "&#x27;");
    expect(html).toContain(escaped(t("tuto.skipAll")));
    expect(html).toContain(escaped(t("tuto.skipAllHint")));
  });

  it("l'anneau et sa flèche ; « À savoir » une fois fini", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, {
        t,
        view: view({
          session: { ...idle, know: { id: "Build", shownAt: 0 } },
          ring: {
            top: 100,
            left: 200,
            width: 40,
            height: 40,
            wide: false,
            row: false,
            plate: true,
            room: 375,
          },
        }),
      }),
    );
    expect(html).toContain('data-testid="tuto-ring"');
    expect(html).toContain('data-plate="true"');
    expect(html).toContain('data-testid="tuto-arrow"');
    expect(html).toContain('data-testid="tuto-know"');
    expect(html).toContain(t("tuto.gotIt"));
    expect(html).not.toContain('data-testid="tuto-reward"');
  });

  it("la récompense sous « À savoir » : seulement les ressources reçues", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, {
        t,
        view: view({
          session: { ...idle, know: { id: "Build", shownAt: 0 } },
          reward: { id: "Build", loot: { sugar: 40, bricks: 0, proteins: 0 } },
        }),
      }),
    );
    expect(html).toContain('data-testid="tuto-reward"');
    expect(html).toContain(t("tuto.reward"));
    expect(html).toContain(
      t("tuto.gain").replace("{n}", "40").replace("{name}", t("resource.sugar")),
    );
    expect(html).not.toContain(t("resource.bricks"));
  });
});
