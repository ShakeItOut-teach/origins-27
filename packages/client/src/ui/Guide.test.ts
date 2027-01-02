import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, FunctionComponent, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guideDesk } from "../game/guideDesk";
import { frontVeil, lookOf } from "../game/guideHold";
import { WORD_MS } from "../game/guideRefusal";
import { mountLive } from "../game/liveHooks.fixture";
import { declared } from "../game/sheetRules";
import { soundSettings } from "../game/soundSettings";
import { readSheet, readTokens } from "../game/tokenSheet.fixture";
import { liftClear, liftOver } from "../game/useGuide";
import { Dialog } from "./Dialog";
import { GlyphButton } from "./GlyphButton";
import { Guide } from "./Guide";
import type { GuideProps } from "./Guide";
import { GuideLine } from "./GuideLine";
import { FakeElement, guideScreen } from "./guideScreen.fixture";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));
vi.mock("../game/tutorialReveal", () => ({ revealTarget: () => false, roomOnScreen: () => null }));

type Root = ReactElement<{
  readonly "data-step": string;
  readonly className?: string;
  readonly children?: readonly ReactElement[];
}>;
type Inner = ReactElement<object, FunctionComponent<object>>;

const born = createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });
const almost = ["Build", "Bricks", "Nucleus", "Divide", "Expedition", "Heroes", "Hunt"] as const;
const ending: PlayerState = {
  ...{ ...born, tier: 5, quests: null },
  tutorialRewards: [...almost, "Attack"],
};
const SETTLED = readTokens().seconds("--dur-appear") * 1000;
const TAB = '[data-testid="tab-cell"]';
const GO = "[data-guide] [data-guide-go]";

function guided(state: PlayerState) {
  const screen = guideScreen();
  const tab = new FakeElement(["button"]);
  screen.shown.set(TAB, [tab]);
  guideDesk().begin();
  const live = mountLive<GuideProps>(Guide, {
    ...{ lang: "fr", state, paused: false, sound: soundSettings() },
    ...{ learned: () => undefined, left: () => undefined, onWords: () => undefined },
  });
  const after = (ms: number): Root | null => {
    vi.advanceTimersByTime(ms);
    return live.tree() as Root | null;
  };
  return { ...screen, tab, after, unmount: live.unmount };
}

const mounted = (tree: unknown, names: string) => {
  const inner = walk(tree).find(({ type }) => typeof type === "function" && type.name === names) as
    Inner | undefined;
  if (inner === undefined) throw new Error(`${names} absent`);
  return mountLive(inner.type, inner.props);
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  guideDesk().stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("une fenêtre de devant (ADR 0279)", () => {
  it("une fenêtre de devant met le guide en pause", () => {
    const { shown, after, isRefused, unmount } = guided(born);
    const front = new FakeElement(["button"]);
    expect(after(400)?.props["data-step"]).toBe("mitochondrion-start");
    expect([isRefused("click", front), isRefused("keydown", front, "Enter")]).toEqual([true, true]);
    shown.set("[data-front]", [new FakeElement()]);
    expect([isRefused("click", front), isRefused("keydown", front, "Enter")]).toEqual([
      false,
      false,
    ]);
    const closer = new FakeElement(["button"]);
    shown.set(".veil", [new FakeElement()]);
    shown.set('[data-testid="glyph-close"]:not(:disabled)', [closer]);
    shown.delete(TAB);
    expect(after(5_000)).toBeNull();
    expect(closer.clicks).toBe(0);
    shown.delete("[data-front]");
    shown.delete(".veil");
    shown.set(TAB, [new FakeElement(["button"])]);
    expect(after(400)?.props["data-step"]).toBe("mitochondrion-start");
    unmount();
  });
});

describe("une police large (ADR 0283)", () => {
  it("les phrases de la bande se mesurent à chaque affichage", () => {
    const { after, unmount } = guided(born);
    const phrase = walk(after(400)).find(
      ({ props }) => (props as Readonly<Record<string, unknown>>)["data-testid"] === "guide-text",
    );
    expect(phrase?.props).toHaveProperty("ref", expect.any(Function));
    unmount();
  });
});

describe("l'onglet « Attaque » déjà choisi (ADR 0288)", () => {
  it("se lit dans la fiche ouverte", () => {
    const { shown, unmount } = guided(born);
    expect(lookOf(born, new Set()).isAttack).toBe(false);
    const tab = '.of-nursery [data-testid="troop-role-frappe"][aria-pressed="true"]';
    shown.set(tab, [new FakeElement(["button"])]);
    expect(lookOf(born, new Set()).isAttack).toBe(true);
    unmount();
  });
});

describe("la fenêtre de fin (G-17)", () => {
  it("le voile du guide lui-même ne le couvre pas", () => {
    const { shown, unmount } = guided(born);
    const own = new FakeElement([], new FakeElement(["[data-guide]"]));
    const sheet = new FakeElement();
    shown.set(".veil", [own]);
    expect(frontVeil()).toBeNull();
    shown.set(".veil", [sheet, own]);
    expect(frontVeil() === (sheet as unknown as Element)).toBe(true);
    unmount();
  });

  it("la fenêtre de fin du guide passe par le dialogue du jeu (F-12, G-17)", () => {
    const { shown, after, unmount } = guided(ending);
    shown.set(GO, [new FakeElement(["button"])]);
    shown.set(".veil", [new FakeElement([], new FakeElement(["[data-guide]"]))]);
    const tree = after(3_000);
    expect(tree?.props["data-step"]).toBe("end");
    expect(tree?.props.className).toBeUndefined();
    const end = mounted(tree, "GuideEnd");
    const frame = end.tree() as ReactElement<ComponentProps<typeof Dialog>>;
    expect(frame.type).toBe(Dialog);
    expect(frame.props.veilClassName).toBe("veil");
    const inside = walk((frame.props.children as (id: string) => ReactNode)("titre"));
    const said = inside.find((one) => "id" in one.props && one.props.id === "titre");
    expect(said?.type).toBe("p");
    const go = inside.find((one) => "data-guide-go" in one.props) as
      ReactElement<{ readonly ref: unknown; readonly onClick: () => void }> | undefined;
    expect(go?.props.ref).toBe(frame.props.initialFocus);
    frame.props.close?.onClose();
    expect(guideDesk().get().seen.has("end")).toBe(false);
    vi.advanceTimersByTime(SETTLED);
    frame.props.close?.onClose();
    expect(guideDesk().get().seen.has("end")).toBe(true);
    unmount();
  });
});

describe("la bande du guide (ADR 0283)", () => {
  it("pendant le guide, le son se coupe dans la bande (G-24)", () => {
    const { after, unmount } = guided(born);
    const last = [after(400)?.props.children ?? []].flat().at(-1);
    const sound = mounted(last, "GuideSound");
    const button = () => propsOf(sound.tree(), GlyphButton);
    expect(button()).toMatchObject({ name: "Son", testId: "guide-sound", pressed: true });
    button()?.onClick();
    expect([soundSettings().get().on, button()?.pressed]).toEqual([false, false]);
    button()?.onClick();
    expect([soundSettings().get().on, button()?.pressed]).toEqual([true, true]);
    const css = readSheet("../ui/Guide.css");
    expect(declared(css, ".guide-sound", "pointer-events")).toBe("auto");
    expect(declared(css, ".guide-sound", "height")).toBe("44px");
    unmount();
  });

  const named = (tree: unknown, name: string) =>
    walk(tree).find(({ type }) => typeof type === "function" && type.name === name);

  it("un toucher refusé s'écrit dans la bande, puis s'en va (ADR 0289)", () => {
    const { after, isRefused, unmount } = guided(born);
    const word = () =>
      (named(after(0), "GuideSaid")?.props as { refusal: { word: string | null } } | undefined)
        ?.refusal.word;
    after(400);
    expect(word()).toBeNull();
    isRefused("click", new FakeElement(["button"]));
    expect(word()).toBe("guide.refused");
    after(WORD_MS);
    expect(word()).toBeNull();
    const css = readSheet("../ui/Guide.css");
    expect(declared(css, ".guide-said > :is(p, .guide-refused)", "grid-area")).toBe("1 / 1");
    unmount();
  });

  it("le fil dit la grande étape par l'épaisseur, et la voix par son numéro (ADR 0289, G-57)", () => {
    const { after, unmount } = guided(born);
    const tree = after(400);
    expect((named(tree, "GuideThread")?.props as { at: number } | undefined)?.at).toBe(1);
    expect((tree?.props as { "aria-label"?: string })["aria-label"]).toBe(
      "Votre guide, étape 1 sur 9",
    );
    const css = readSheet("../ui/Guide.css");
    expect(declared(css, ".guide-thread i", "height")).toBe("1px");
    expect(declared(css, ".guide-thread .is-reached", "height")).toBe("3px");
    expect(declared(css, ".guide-thread", "position")).toBe("absolute");
    unmount();
  });

  it("une image suit le nom, entre parenthèses, et se tait au lecteur d'écran (ADR 0283)", () => {
    const text = "Produisez [l’ATP|sugar] en construisant [la Mitochondrie|mitochondrion].";
    const markup = renderToStaticMarkup(createElement(GuideLine, { text }));
    expect(markup).toContain("/organites/organite-mitochondrion.webp");
    expect(markup).toContain('data-icon="sugar"');
    const heard = markup.replace(/<span class="guide-sign" aria-hidden="true">.*?\)<\/span>/g, "");
    expect(heard.replace(/<[^>]+>/g, "")).toBe("Produisez l’ATP en construisant la Mitochondrie.");
  });

  it("« Continuer sans guide » monte au-dessus d'un bouton qu'il cacherait", () => {
    expect(liftOver(null, 850)).toBe(0);
    expect(liftOver({ top: 790, bottom: 845 }, 850)).toBe(0);
    expect(liftOver({ top: 200, bottom: 400 }, 850)).toBe(0);
    const lift = liftOver({ top: 700, bottom: 758 }, 850);
    expect(850 - lift).toBeLessThan(700);
  });

  it("les deux choix de mots se posent tout en bas tant qu'il n'y a pas de barre", () => {
    const css = readSheet("../ui/Guide.css");
    const words = ":root:not(:has(.tabbar)) .guide.is-band .guide-acts:has(.guide-words)";
    expect(declared(css, words, "bottom")).toBe("max(var(--space-3), env(safe-area-inset-bottom))");
    const foot = ":root:not(:has(.tabbar)):has(.guide-words) .cell-foot";
    expect(declared(css, foot, "visibility")).toBe("hidden");
  });

  it("sous 660 px de haut, le choix des mots laisse voir l'organite tout juste bâti", () => {
    const after = readSheet("../ui/Guide.css").split("@media (max-height: 659px)")[1];
    const low = after?.split("\n}\n")[0] ?? "";
    const words = ":root:not(:has(.tabbar)) .guide.is-band .guide-acts:has(.guide-words)";
    expect(declared(low, words, "bottom")).toBe("max(var(--space-1), env(safe-area-inset-bottom))");
    expect(declared(low, ".guide-words[data-tuto-ring]", "--tuto-offset")).toBe("-5px");
  });

  it("« Continuer sans guide » ne cache pas le prix de la naissance", () => {
    const tray = { top: 560, bottom: 740 };
    const birth = { top: 676, bottom: 724 };
    expect(740 - liftClear(birth, tray, 740)).toBeLessThan(tray.top);
    const finish = { top: 500, bottom: 548 };
    expect(740 - liftClear(finish, tray, 740)).toBeLessThan(finish.top);
    const card = { top: 200, bottom: 300 };
    expect(740 - liftClear(card, tray, 740)).toBe(548);
    expect(liftClear(birth, null, 740)).toBe(liftOver(birth, 740));
    expect(liftClear(null, tray, 740)).toBe(0);
  });

  it("la petite cellule remue sans grossir (G-52)", () => {
    const css = readSheet("../ui/Guide.css");
    expect(css).not.toContain("scale(");
    const shaken = `[data-tuto-shake][data-tuto-ring][data-tuto-ring]::before,
      [data-tuto-shake][data-tuto-ring][data-tuto-ring]::after, [data-tuto-shake] .guide-figure`;
    expect(declared(css, shaken, "animation")).toContain("guide-shake");
    expect(declared(css, shaken, "transform")).toBe("rotate(16deg)");
  });

  it("sous 360 px, un toucher refusé fait revenir la petite cellule (G-15)", () => {
    const narrow = readSheet("../ui/Guide.css").split("@media (max-width: 359px) {")[1] ?? "";
    const figure = "[data-tuto-shake] .guide-figure";
    expect(declared(narrow, figure, "display")).toBe("block");
    expect(declared(narrow, figure, "position")).toBe("absolute");
    const sound = "[data-tuto-shake] .guide-sound .line-icon";
    expect(declared(narrow, sound, "visibility")).toBe("hidden");
  });

  it("reproposée, l'aide se répond dans la bande : rien du jeu n'est caché (ADR 0289)", () => {
    const css = readSheet("../ui/Guide.css");
    expect(declared(css, ".guide-answers", "display")).toBe("flex");
    expect(declared(css, ".guide-answers", "position")).toBeNull();
    expect(declared(css, ".guide-answers .button", "min-height")).toBe("44px");
    expect(readSheet("../ui/GuideAgain.tsx")).not.toContain("guide-acts");
  });

  it("les deux boutons d'une astuce font 44 px, avec un texte de 13 px (G-11)", () => {
    const css = readSheet("../ui/Guide.css");
    expect(declared(css, ".guide-tips .button", "min-height")).toBe("44px");
    expect(declared(css, ".guide-tips .button", "font-size")).toBe("var(--font-size-2)");
  });

  it("les deux boutons d'une astuce tiennent dans leur rangée", () => {
    const css = readSheet("../ui/Guide.css");
    const room = "max(45px, calc(var(--counters-room) - var(--guide-room)))";
    expect(declared(css, ".guide-tips", "height")).toBe(room);
    expect(declared(css, ".guide-tips", "border-bottom")).toBe("var(--line)");
    const band = ".guide.is-band:has(.guide-tips)";
    expect(declared(css, band, "border-bottom-color")).toBe("transparent");
  });

  it("les interlignes et les graisses du guide, de la Paroi et des marches suivent la charte (G-41, G-42)", () => {
    expect(declared(readSheet("../ui/Guide.css"), ".guide", "line-height")).toBe("1.35");
    expect(readSheet("../ui/DefenseView.css")).not.toMatch(/\/1\.2\b/);
    expect(readSheet("../ui/MarchRows.css")).not.toMatch(/500[^;]*--font-text/);
  });
});
