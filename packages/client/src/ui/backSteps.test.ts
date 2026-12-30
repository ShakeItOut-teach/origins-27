import { withCrowd } from "@o27/core";
import { BANNER_IDS } from "@o27/data";
import type * as React from "react";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import type { CheatReportRead } from "../game/cheat-judge";
import { mountLive } from "../game/liveHooks.fixture";
import { allied } from "../game/neighbours.fixture";
import { comeBackToPage } from "../game/placeScroll";
import type * as PlaceScroll from "../game/placeScroll";
import { refocus } from "../game/refocus";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { SYMBIOSOME } from "../game/tutorialMarks";
import { OnScreen, useBackKey, useBackTrail } from "../game/useBackKey";
import { usePlace } from "../game/usePlace";
import { BackLink } from "./BackLink";
import { BackNote } from "./BackNote";
import { CheatJudge } from "./CheatJudge";
import { CheatJudgeChoose } from "./CheatJudgeChoose";
import { CheatJudgeConfirm } from "./CheatJudgeConfirm";
import { CutGoTo } from "./CutGoTo";
import { EndFriendship } from "./EndFriendship";
import { propsOf, walk } from "./heldHooks.fixture";
import { JournalSheet } from "./JournalSheet";
import { LotQueue } from "./LotQueue";
import { NameChoice } from "./NamesPanel";
import { PoliticsPanel } from "./PoliticsPanel";
import { SpeedBadge } from "./SpeedBadge";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../game/refocus", () => ({ refocus: vi.fn() }));
vi.mock("../game/placeScroll", async (original) => ({
  ...(await original<typeof PlaceScroll>()),
  comeBackToPage: vi.fn(),
}));

interface Shown {
  readonly className?: string;
  readonly "aria-selected"?: boolean;
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

const shownIn = (tree: unknown): readonly Shown[] => walk(tree).map(({ props }) => props as Shown);

const press = (tree: unknown, id: string): void => {
  const found = shownIn(tree).find((one) => one["data-testid"] === id);
  if (found === undefined) throw new Error(`introuvable : ${id}`);
  found.onClick?.();
};
const shows = (tree: unknown, id: string): boolean =>
  shownIn(tree).some((one) => one["data-testid"] === id);

let device = phone();
beforeEach(() => {
  device = phone([], true, startBackKey);
  device.touch();
  vi.mocked(refocus).mockClear();
  vi.mocked(comeBackToPage).mockClear();
});

describe("le retour, écran par écran (ADR 0269)", () => {
  it("devant « Ne plus être amis ? », il vaut « Annuler », jamais « Oui »", () => {
    const [onEnd, onEnded] = [vi.fn(() => Promise.resolve(true)), vi.fn()];
    const live = mountLive(EndFriendship, { lang: "fr", name: "Velox", onEnd, onEnded });
    press(live.tree(), "friend-end");
    expect(shows(live.tree(), "friend-end")).toBe(false);
    device.back();
    expect(shows(live.tree(), "friend-end")).toBe(true);
    expect([onEnd.mock.calls.length, onEnded.mock.calls.length]).toEqual([0, 0]);
  });

  it("devant « Retirer ce nom ? », il revient en arrière sans rien envoyer", () => {
    const [onKeep, onWithdraw] = [vi.fn(), vi.fn()];
    const base = { name: "Velox", lang: "fr", isBusy: false, isSending: false } as const;
    const live = mountLive(NameChoice, { ...base, onKeep, onWithdraw });
    press(live.tree(), "names-withdraw");
    expect(shows(live.tree(), "names-question")).toBe(true);
    device.back();
    expect(shows(live.tree(), "names-question")).toBe(false);
    expect([onKeep.mock.calls.length, onWithdraw.mock.calls.length]).toEqual([0, 0]);
  });

  it("un lien « Retour » suffit : le geste fait ce qu'il fait", () => {
    const onBack = vi.fn();
    const live = mountLive(BackLink, { lang: "fr", testId: "retour", onBack });
    device.back();
    expect(onBack).toHaveBeenCalledOnce();
    live.unmount();
    device.touch();
    device.back();
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("les onglets d'une fiche se remontent un à un, puis plus rien", () => {
    const show = vi.fn();
    const live = mountLive(
      ({ at }: { at: string }) => {
        useBackTrail(at, show, { tabs: "onglet" });
        return null;
      },
      { at: "profil" },
    );
    live.set({ at: "amis" });
    live.set({ at: "réglages" });
    device.back();
    expect(show).toHaveBeenLastCalledWith("amis");
    live.set({ at: "amis" });
    device.back();
    expect(show).toHaveBeenLastCalledWith("profil");
    live.set({ at: "profil" });
    device.touch();
    device.back();
    expect(show).toHaveBeenCalledTimes(2);
    expect(device.key.isLast()).toBe(true);
  });

  it("une rubrique revient à la précédente, un onglet à la Cellule, la Cellule prévient", () => {
    let go: ReturnType<typeof usePlace>[1] = () => undefined;
    const live = mountLive(() => {
      const [here, move] = usePlace({ tier: 12, inAlliance: true });
      go = move;
      return `${here.tab} ${String(here.rubric)}`;
    }, {});
    const start = live.tree();
    go("map", "chart");
    live.tree();
    device.touch();
    go("alliance", "news");
    live.tree();
    device.touch();
    go("alliance", "chat");
    expect(live.tree()).toBe("alliance chat");
    expect(comeBackToPage).not.toHaveBeenCalled();
    device.back();
    expect(live.tree()).toBe("alliance news");
    expect(comeBackToPage).toHaveBeenCalledOnce();
    device.back();
    expect(live.tree()).toBe(start);
    expect(device.key.isLast()).toBe(false);
    device.back();
    expect(device.key.isLast()).toBe(true);
  });

  it("la phrase se dit dans les deux langues, et se tait le reste du temps", () => {
    const words = (lang: "fr" | "en", isLast: boolean): string =>
      renderToStaticMarkup(
        createElement(BackNote, {
          language: { lang: () => lang, subscribe: () => () => undefined },
          backKey: { isLast: () => isLast, subscribe: () => () => undefined },
          front: () => null,
        }),
      );
    expect(words("fr", true)).toContain("Encore un retour pour quitter le jeu.");
    expect(words("en", true)).toContain("Go back once more to leave the game.");
    expect(words("fr", false)).toBe('<div role="status"></div>');
  });

  it("devant « Confirmer la guerre », il annule : un toucher ensuite redemande", () => {
    const base = allied();
    const mine = base.alliance?.banner;
    const other = BANNER_IDS.find((id) => id !== mine);
    if (mine === undefined || other === undefined) throw new Error("bannières attendues");
    const politics = { leaders: { [mine]: base.slot }, wars: [], votes: {} };
    const state = withCrowd(base, { cards: [], politics });
    const onOrder = vi.fn(() => true);
    const live = mountLive(PoliticsPanel, { state, lang: "fr", onOrder });
    press(live.tree(), `declare-${other}`);
    live.tree();
    device.back();
    press(live.tree(), `declare-${other}`);
    expect(onOrder).not.toHaveBeenCalled();
  });

  it("au jugement d'une triche, il remonte d'une étape à la fois et ne juge personne", () => {
    const report: CheatReportRead = {
      ...{ id: 7, sorte: "meme_ip", creeLe: 0 },
      comptes: [
        {
          ...{ nom: "Amibe", palier: 3, zone: 1, place: 14, monde: 1, visiteur: false },
          ...{ role: null, pillages: 0, numero: 1, pris: 0, subi: 0, tricheurPossible: true },
        },
      ],
    };
    const onJudge = vi.fn(() => Promise.resolve("done" as const));
    const live = mountLive(CheatJudge, { report, lang: "fr", disabled: false, onJudge });
    press(live.tree(), "cheat-judge");
    propsOf(live.tree(), CheatJudgeChoose)?.onChange({ 1: "tricheur" });
    propsOf(live.tree(), CheatJudgeChoose)?.onNext();
    expect(propsOf(live.tree(), CheatJudgeConfirm)).not.toBeNull();
    device.back();
    expect(propsOf(live.tree(), CheatJudgeConfirm)).toBeNull();
    expect(propsOf(live.tree(), CheatJudgeChoose)).not.toBeNull();
    device.back();
    expect(shows(live.tree(), "cheat-judge")).toBe(true);
    expect(onJudge).not.toHaveBeenCalled();
  });

  it("pendant l'envoi d'une décision, le retour prévient et la question reste", () => {
    const base = { name: "Velox", lang: "fr", isSending: false } as const;
    const acts = { onKeep: vi.fn(), onWithdraw: vi.fn() };
    const live = mountLive(NameChoice, { ...base, ...acts, isBusy: false });
    press(live.tree(), "names-withdraw");
    live.set({ ...base, ...acts, isBusy: true, isSending: false });
    device.back();
    expect(shows(live.tree(), "names-question")).toBe(true);
    expect(device.key.isLast()).toBe(true);
    expect(device.step).not.toHaveBeenCalled();
  });

  it("ce qui est dans un onglet caché ne mange pas de retour", () => {
    const leave = vi.fn();
    const Asking = () => {
      useBackKey(leave);
      return null;
    };
    const context = OnScreen as unknown as { _currentValue: boolean };
    context._currentValue = false;
    const live = mountLive(Asking, {});
    device.back();
    expect(leave).not.toHaveBeenCalled();
    expect(device.key.isLast()).toBe(true);
    context._currentValue = true;
    live.set({});
    device.touch();
    device.back();
    expect(leave).toHaveBeenCalledOnce();
  });

  it("les tris des Rapports se remontent, comme les catégories du Classement", () => {
    const live = mountLive(JournalSheet, {
      ...{ state: allied(), lang: "fr", isNew: () => false, onClose: vi.fn() },
      ...{ onRevenge: vi.fn(), onSpy: vi.fn(), onSee: vi.fn() },
    });
    const chosen = (): readonly unknown[] =>
      shownIn(live.tree())
        .filter((one) => one["aria-selected"] === true)
        .map((one) => one["data-testid"]);
    press(live.tree(), "journal-tab-fights");
    expect(chosen()).toEqual(["journal-tab-fights"]);
    device.back();
    expect(chosen()).toEqual(["journal-tab-all"]);
    expect(refocus).toHaveBeenCalledWith('[data-testid="journal-tab-all"]', {
      preventScroll: true,
    });
  });

  it("changer de vitesse garde la marque de l'entrée et recharge sur place", () => {
    const reload = vi.fn();
    const replaceState = vi.fn();
    vi.stubGlobal("window", {
      history: { state: "o27-back:3", replaceState },
      location: { reload },
    });
    const live = mountLive(SpeedBadge, { speed: 60, lang: "fr" });
    shownIn(live.tree())
      .find((one) => one.className === "speed-pill")
      ?.onClick?.();
    for (const [id, search] of [
      ["speed-600", "?vitesse=600"],
      ["speed-restart", "?vitesse=60&recommencer=1"],
      ["speed-leave", "?vitesse=1"],
    ] as const) {
      press(live.tree(), id);
      expect(replaceState).toHaveBeenLastCalledWith("o27-back:3", "", search);
    }
    vi.unstubAllGlobals();
    expect(reload).toHaveBeenCalledTimes(3);
  });

  it("le retour rend le focus à ce qui reste à l'écran, sans faire défiler", () => {
    const given = (target: string): void => {
      expect(refocus).toHaveBeenLastCalledWith(target, { preventScroll: true });
    };
    let go: ReturnType<typeof usePlace>[1] = () => undefined;
    const place = mountLive(() => {
      go = usePlace({ tier: 12, inAlliance: true })[1];
      return null;
    }, {});
    go("alliance", "news");
    place.tree();
    go("alliance", "chat");
    place.tree();
    device.touch();
    device.back();
    given('[data-page-tab][aria-selected="true"]');
    place.tree();
    device.back();
    given(SYMBIOSOME);
    place.unmount();

    const tabs = mountLive(
      ({ at }: { at: string }) => {
        useBackTrail(at, vi.fn(), { tabs: "onglet" });
        return null;
      },
      { at: "profil" },
    );
    tabs.set({ at: "amis" });
    device.touch();
    device.back();
    given('[data-testid="onglet-profil"]');
    tabs.unmount();

    const goTo = mountLive(CutGoTo, { lang: "fr", onGo: vi.fn() });
    press(goTo.tree(), "coords-go-open");
    goTo.tree();
    device.touch();
    device.back();
    given('[data-testid="coords-go-open"]');
    goTo.unmount();

    const onOpen = vi.fn();
    const queue = {
      lang: "fr",
      lines: [],
      lastFirst: false,
      timed: false,
      testId: "file",
    } as const;
    mountLive(LotQueue, { ...queue, open: true, onOpen, children: null });
    device.touch();
    device.back();
    expect(onOpen).toHaveBeenCalledWith(false);
    given('[data-testid="births-line"]');
  });
});

describe("la phrase du second retour : sa place et sa voix (ADR 0269)", () => {
  const props = {
    language: { lang: () => "fr" as const, subscribe: () => () => undefined },
    backKey: { isLast: () => true, subscribe: () => () => undefined },
  };

  it("la phrase prend sa ligne dans l'en-tête, jamais sur la page", () => {
    const css = readSheet("../ui/Counters.css");
    expect(declared(css, ".counters", "padding")).toContain("1.25 * var(--back-room, 0px)");
    const html = renderToStaticMarkup(createElement(BackNote, { ...props, front: () => null }));
    expect(html).toMatch(/^<div role="status"><p class="back-note" style="top:calc\(/);
    expect(html).toContain("var(--counters-room) - var(--back-room) - var(--space-3)");
  });

  it("devant le film, l'invitation d'un ami commence sous la phrase", () => {
    const line = declared(readSheet("../ui/BackNote.css"), ".back-note", "font");
    expect(line).toContain("/ var(--space-4) ");
    const css = readSheet("../ui/InvitedBy.css");
    expect(declared(css, ".invited-by", "padding")).toMatch(/^max\(var\(--space-4\), env/);
  });

  it("devant une fenêtre, la phrase se dit dedans", () => {
    const sheet = { nodeType: 1 } as Element;
    const shown = mountLive(BackNote, { ...props, front: () => sheet }).tree();
    const parts = (shown as { readonly props: { readonly children: readonly unknown[] } }).props
      .children;
    expect(renderToStaticMarkup(parts[0] as ReactNode)).toBe('<div role="status"></div>');
    const inside = parts[1] as { readonly containerInfo: unknown; readonly children: ReactNode };
    expect(isValidElement(inside)).toBe(false);
    expect(inside.containerInfo).toBe(sheet);
    const html = renderToStaticMarkup(inside.children);
    expect(html).toMatch(/^<p class="back-note" role="alert"/);
    expect(html).toContain("Encore un retour pour quitter le jeu.");
  });
});
