import { MICRO } from "@o27/core";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import type { Live } from "../game/liveHooks.fixture";
import { onLootHome } from "../game/lootFlight";
import { declared, layerNumber } from "../game/sheetRules";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { ChestActs } from "./ChestActs";
import { ChestHaul } from "./ChestHaul";
import { ChestItems } from "./ChestItems";
import { ChestOverlay } from "./ChestOverlay";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks(real) };
});

/** Le coffre à ouvrir, avant qu'on le touche. */
function closed(waiting: number, all: boolean): string {
  const nothing = () => null;
  return renderToStaticMarkup(
    createElement(ChestOverlay, {
      lang: "fr",
      title: "Coffre du Léviathan",
      tone: "leviathan",
      waiting,
      onOpen: nothing,
      ...(all ? { onOpenAll: nothing } : {}),
      onNext: () => undefined,
      onClose: () => undefined,
    }),
  );
}

describe("ouvrir tous les coffres d'un geste (QV-09)", () => {
  it("plusieurs coffres attendent : le bouton dit combien", () => {
    expect(closed(3, true)).toContain("Ouvrir les 3 coffres");
  });

  it("un seul coffre, ou un coffre de quête : pas de bouton", () => {
    expect(closed(1, true)).not.toContain('data-testid="chest-open-all"');
    expect(closed(3, false)).not.toContain('data-testid="chest-open-all"');
  });
});

type Parts = Readonly<Record<string, unknown>> & {
  readonly children?: unknown;
  readonly onClick?: () => void;
  readonly ref?: { current: unknown };
};
type OverlayProps = Parameters<typeof ChestOverlay>[0];

const THREE_CHESTS = {
  loot: {
    sugar: 480 * MICRO,
    bricks: 240 * MICRO,
    proteins: 36 * MICRO,
    energy: 9,
    boosts: 3,
  },
  count: 3,
};
const LOOT = { sugar: 0, bricks: 0, proteins: 40 * MICRO, energy: 10, boosts: 2 };

const WRITTEN = { getBoundingClientRect: () => ({ x: 10, y: 20, width: 40, height: 20 }) };

let scene: Live<OverlayProps> | null = null;
const focused: string[] = [];
const partsOf = (tree: unknown) =>
  walk(tree).flatMap((one) =>
    one.type === ChestActs ? walk(ChestActs(one.props as Parameters<typeof ChestActs>[0])) : [one],
  ) as ReactElement<Parts>[];
const part = (tree: unknown, id: string) =>
  partsOf(tree).find((one) => one.props["data-testid"] === id);

function live(props: Partial<OverlayProps>) {
  const onClose = vi.fn();
  const attach = (tree: unknown): void => {
    for (const { props: found } of partsOf(tree))
      if (found.ref !== undefined)
        found.ref.current = { focus: () => focused.push(String(found["data-testid"])) };
    const list = (propsOf(tree, ChestItems) ?? propsOf(tree, ChestHaul))?.list as
      { current: unknown } | undefined;
    if (list !== undefined) list.current = { querySelector: () => WRITTEN };
    const main = propsOf(tree, ChestHaul)?.main as { current: unknown } | undefined;
    if (main !== undefined) main.current = { focus: () => focused.push("bilan") };
  };
  const all: OverlayProps = {
    lang: "fr",
    title: "Coffre du Léviathan",
    tone: "leviathan",
    waiting: 1,
    onOpen: () => ({ loot: LOOT, count: 1 }),
    onNext: () => undefined,
    onClose,
    ...props,
  };
  const mounted = mountLive(ChestOverlay, all, attach);
  scene = mounted;
  const tree = () => mounted.tree();
  const click = (id: string): void => part(tree(), id)?.props.onClick?.();
  return {
    tree,
    click,
    onClose,
    said: () => part(tree(), "chest-said")?.props.children,
    open: (waiting: number) => {
      click("chest-box");
      mounted.set({ ...all, waiting });
    },
  };
}

describe("le champignon est une fenêtre du jeu (F-12, G-17, ADR 0166)", () => {
  afterEach(() => {
    scene?.unmount();
    scene = null;
    focused.length = 0;
    vi.unstubAllGlobals();
  });
  const start = (props: Partial<OverlayProps> = {}) => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    return live(props);
  };

  it("le champignon passe par le dialogue du jeu, avec sa croix", () => {
    const { tree } = start();
    const dialog = propsOf(tree(), Dialog);
    expect(dialog?.close?.label).toBe("Fermer");
    expect(dialog?.initialFocus?.current).not.toBeNull();
    expect(part(tree(), "chest-title")?.props.id).toBe(dialog?.titleId);
    expect(propsOf(tree(), GlyphClose)).not.toBeNull();
  });

  it("ouvert, le focus va au bouton principal", () => {
    start().open(2);
    expect(focused).toEqual(["chest-next"]);
    focused.length = 0;
    start().open(0);
    expect(focused).toEqual(["chest-close"]);
  });

  it("le bouton principal s'en va : le focus passe à celui qui reste", () => {
    const { open } = start();
    open(2);
    open(0);
    expect(focused).toEqual(["chest-next", "chest-close"]);
  });

  it("fermé après l'ouverture, d'où que ce soit, le butin s'envole", () => {
    const flown: string[] = [];
    const stop = onLootHome((launches) => flown.push(...launches.map(({ kind }) => kind)));
    for (const how of ["croix", "fond"]) {
      const { tree, open, onClose } = start();
      open(0);
      if (how === "croix") propsOf(tree(), GlyphClose)?.onClose();
      else propsOf(tree(), Dialog)?.close?.onClose();
      expect(onClose, how).toHaveBeenCalledTimes(1);
    }
    stop();
    expect(flown).toEqual(["proteins", "energy", "proteins", "energy"]);
  });

  it("la zone de la voix est là, vide, avant l'ouverture ; ouvert, elle dit chaque gain", () => {
    const { said, open, tree } = start();
    expect(part(tree(), "chest-said")?.props.role).toBe("status");
    expect(said()).toBe("");
    open(0);
    const words = String(said());
    for (const one of [
      "Protéines\u00a0: +40",
      "Énergie\u00a0: +5",
      "Accélérateurs gagnés\u00a0: 2",
    ])
      expect(words).toContain(one);
  });

  it("un coffre déjà ouvert ailleurs le dit, à l'écran et à la voix, et reste fermé", () => {
    const { tree, open, said, onClose } = start({
      onOpen: () => null,
      onOpenAll: () => null,
    });
    open(3);
    expect(onClose).not.toHaveBeenCalled();
    expect(said()).toBe("Ce coffre n’est plus là\u00a0: il a déjà été ouvert.");
    expect(part(tree(), "chest-hint")?.props.children).toBe(said());
    expect(part(tree(), "chest-box")?.props.disabled).toBe(true);
    expect(part(tree(), "chest-open-all")).toBeUndefined();
    expect(focused).toEqual(["chest-close"]);
  });
});

describe("plusieurs coffres de ressources : le même bilan (ADR 0185)", () => {
  afterEach(() => {
    scene?.unmount();
    scene = null;
    focused.length = 0;
    vi.unstubAllGlobals();
  });
  const opened = () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const one = live({ waiting: 3, onOpenAll: () => THREE_CHESTS });
    one.click("chest-open-all");
    return one;
  };

  it("le bilan prend la place du coffre, et la voix dit combien se sont ouverts et chaque gain", () => {
    const { tree, said } = opened();
    expect(propsOf(tree(), ChestHaul)?.loot).toEqual(THREE_CHESTS.loot);
    expect(part(tree(), "chest-box")).toBeUndefined();
    expect(propsOf(tree(), ChestItems)).toBeNull();
    expect(propsOf(tree(), ChestActs)).toBeNull();
    expect(said()).toMatch(
      /^3 coffres ouverts\u00a0: ATP\u00a0: \+480, .* et Accélérateurs gagnés\u00a0: 3$/,
    );
  });

  it("le dialogue garde un titre, et le focus va à « Continuer »", () => {
    const { tree } = opened();
    expect(propsOf(tree(), ChestHaul)?.titleId).toBe(propsOf(tree(), Dialog)?.titleId);
    expect(focused).toEqual(["bilan"]);
  });

  it("le bilan des ressources couvre tout l'écran : toucher à côté ne le ferme pas", () => {
    expect(propsOf(opened().tree(), Dialog)).toMatchObject({
      veilClassName: "veil chest-veil is-summary",
      className: expect.stringMatching(/^chest-stage .* is-summary$/) as string,
    });
    const veil = readSheet("../ui/ChestOverlay.css");
    expect(declared(veil, ".chest-veil.is-summary", "padding")).toBe("0");
    const scene = ruleOf(
      readSheet("../ui/StageHead.css"),
      ".capsule-stage,\n.chest-stage.is-summary",
    );
    expect(scene).toMatch(/ width: 100%;/);
    expect(scene).toMatch(/ height: 100dvh;/);
  });

  it("« Continuer », la croix et Échap le ferment, et le butin s'envole", () => {
    const flown: string[] = [];
    const stop = onLootHome((launches) => flown.push(launches.map(({ kind }) => kind).join(" ")));
    const ways = [
      (tree: unknown) => propsOf(tree, ChestHaul)?.close.onClose(),
      (tree: unknown) => propsOf(tree, Dialog)?.close?.onClose(),
    ];
    for (const way of ways) {
      const { tree, onClose } = opened();
      way(tree());
      expect(onClose).toHaveBeenCalledTimes(1);
      scene?.unmount();
    }
    stop();
    expect(flown).toEqual(["sugar bricks proteins energy", "sugar bricks proteins energy"]);
  });

  it("un seul coffre ouvert sur plusieurs : la scène du coffre, pas de bilan", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { tree, click } = live({ waiting: 3, onOpenAll: () => ({ loot: LOOT, count: 1 }) });
    click("chest-open-all");
    expect(propsOf(tree(), ChestHaul)).toBeNull();
    expect(propsOf(tree(), ChestItems)?.loot).toEqual(LOOT);
  });
});

describe("la couche du coffre (F-08)", () => {
  it("le voile du coffre prend sa couche aux jetons, derrière les grains qui volent", () => {
    const tokens = readSheet("../theme/tokens.css");
    const layer = declared(readSheet("../ui/ChestOverlay.css"), ".chest-veil", "z-index");
    expect(layer).toBe("var(--layer-chest)");
    expect(layerNumber(tokens, "var(--layer-flights)")).toBeGreaterThan(
      layerNumber(tokens, layer ?? ""),
    );
  });
});

describe("le chapeau du coffre champignon (G-54, ADR 0152)", () => {
  const app = readSheet("../ui/ChestOverlay.css");
  const tokens = readSheet("../theme/tokens.css");
  /** Une couleur `#rrggbb` des jetons, en trois nombres. */
  const color = (name: string): number[] => {
    const hex = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(tokens)?.[1] ?? "";
    return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  };

  it("son lavis flou n'est mélangé à rien : seule l'exception du flou est écrite", () => {
    const spore = [...app.matchAll(/\.spore[\w-]* \{[^}]*\}/g)].map((rule) => rule[0]);
    expect(spore.length).toBeGreaterThan(0);
    for (const rule of spore) expect(rule).not.toMatch(/mix-blend-mode/);
  });

  it("posé sur le papier sombre, il garde trois teintes distinctes : quête, défi, Léviathan", () => {
    const wash = /\.spore-wash \{[^}]*opacity: ([\d.]+);/.exec(app)?.[1];
    const alpha = Number(wash);
    expect(alpha).toBeGreaterThan(0);
    const paper = color("panel");
    const tones = ["plate-verdigris", "plate-gamboge", "plate-madder"].map((name) =>
      color(name).map((value, i) => alpha * value + (1 - alpha) * (paper[i] ?? 0)),
    );
    for (const [i, one] of tones.entries())
      for (const other of tones.slice(i + 1)) {
        const gap = Math.max(...one.map((value, c) => Math.abs(value - (other[c] ?? 0))));
        expect(gap).toBeGreaterThan(24);
      }
  });
});
