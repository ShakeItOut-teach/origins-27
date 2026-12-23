import { createPlayer, DAY_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { cutScene } from "../game/cutScene";
import { SHOW_ALL } from "../game/mapFilter";
import type * as MapFocus from "../game/mapFocus";
import { declared } from "../game/sheetRules";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { OceanCut } from "./OceanCut";

const asked = vi.hoisted((): { spot: { x: number; y: number } | null } => ({ spot: null }));

vi.mock("../game/mapFocus", async (original) => ({
  ...(await original<typeof MapFocus>()),
  useFocusSpot: (open: (spot: { x: number; y: number }, marked: boolean) => void) => {
    const spot = asked.spot;
    asked.spot = null;
    if (spot !== null) open(spot, true);
  },
}));

const SEASON = 1_800_000_000_000;
const noop = (): void => undefined;
const SHOW = { prey: true, world: true, predators: true };
const state: PlayerState = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const read = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");
const tokens = read("../theme/tokens.css");
const styles = [
  read("../theme/app.css"),
  ...disk
    .readdirSync(new URL("./", import.meta.url))
    .filter((name) => name.endsWith(".css"))
    .map((name) => read(`./${name}`)),
];

function layerOf(classes: readonly string[]): number | null {
  for (const name of classes) {
    for (const css of styles) {
      const value = declared(css, `.${name}`, "z-index");
      if (value === null || value === "auto") continue;
      const token = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
      return Number(token === undefined ? value : declared(tokens, ":root", token));
    }
  }
  return null;
}

function pageLayer(html: string, testId: string): number | null {
  const open: string[][] = [];
  for (const [tag, close, attributes = ""] of html.matchAll(
    /<(\/?)[a-z][\w-]*((?:\s[^\s=>/]+(?:="[^"]*")?)*)\/?>/g,
  )) {
    if (close === "/") {
      open.pop();
      continue;
    }
    open.push((/\sclass="([^"]*)"/.exec(attributes)?.[1] ?? "").split(" "));
    if (attributes.includes(`data-testid="${testId}"`)) {
      return open.map(layerOf).find((layer) => layer !== null) ?? null;
    }
    if (tag.endsWith("/>")) open.pop();
  }
  throw new Error(`${testId} n'est pas à l'écran`);
}

const cut = (hidden = false): string =>
  renderToStaticMarkup(
    createElement(OceanCut, {
      hidden,
      state,
      lang: "fr",
      showPrey: true,
      showWorld: true,
      showPredators: true,
      onOrder: () => true,
      onOpenStore: noop,
      onHome: noop,
    }),
  );

function cutOnRival(): string {
  const target = cutScene(state, SHOW, SHOW_ALL).placed.find(
    (placed) => placed.target.kind === "rival",
  )?.target;
  if (target?.kind !== "rival") throw new Error("aucun rival sur la coupe");
  asked.spot = { x: target.rival.x, y: target.rival.y };
  return cut();
}

const tabsLayer = layerOf(["tabbar"]) ?? Number.NaN;

describe("une fiche ouverte depuis la Carte passe devant les onglets", () => {
  it("la carte reste sous les onglets : on change d'onglet de partout", () => {
    expect(pageLayer(cut(), "map-home")).toBeLessThan(tabsLayer);
  });

  it("la fiche d'un rival, son bouton d'envoi et le voile qui la ferme sont devant", () => {
    const html = cutOnRival();
    for (const part of ["rival-sheet", "rival-raid", "dialog-backdrop"]) {
      expect(pageLayer(html, part), part).toBeGreaterThan(tabsLayer);
    }
  });

  it("la récolte automatique demande sa fenêtre à la carte, et ne l'ouvre pas dans un outil", () => {
    const onNotice = vi.fn();
    const press = (on: boolean, accepted: boolean): void => {
      const button = AutoHarvestButton({
        lang: "fr",
        on,
        onOrder: () => accepted,
        onNotice,
      }) as ReactElement<{ onClick: () => void }>;
      button.props.onClick();
    };
    press(true, true);
    press(false, false);
    expect(onNotice).not.toHaveBeenCalled();
    press(false, true);
    expect(onNotice).toHaveBeenCalledOnce();
  });
});
