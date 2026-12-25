import { isAlly, oceanRivals } from "@o27/core";
import { createElement } from "react";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type * as MapFocus from "../game/mapFocus";
import type { MapMoment } from "../game/mapMemory";
import type * as UseFrame from "../game/useFrame";
import type * as UseMapThread from "../game/useMapThread";
import { declared, layerNumber } from "../game/sheetRules";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { MapOverlays } from "./MapView";
import { FRAME, map, mapProps, state } from "./mapView.fixture";

const asked = vi.hoisted((): { spot: { x: number; y: number } | null } => ({ spot: null }));
const staged = vi.hoisted((): { moment: MapMoment } => ({ moment: null }));

vi.mock("../game/useMapThread", async (original) => {
  const real = await original<typeof UseMapThread>();
  return {
    ...real,
    useMapThread: (...args: Parameters<typeof real.useMapThread>) => ({
      ...real.useMapThread(...args),
      moment: staged.moment,
    }),
  };
});

vi.mock("../game/useFrame", async (original) => ({
  ...(await original<typeof UseFrame>()),
  useFrame: () => FRAME,
}));

vi.mock("../game/mapFocus", async (original) => ({
  ...(await original<typeof MapFocus>()),
  useFocusSpot: (open: (spot: { x: number; y: number }, marked: boolean) => void) => {
    const spot = asked.spot;
    asked.spot = null;
    if (spot !== null) open(spot, true);
  },
}));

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
      return layerNumber(tokens, value);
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

function mapOnRival(): string {
  const rival = oceanRivals(state).find((one) => !isAlly(state, one));
  if (rival === undefined) throw new Error("aucun rival sur la carte");
  asked.spot = { x: rival.x, y: rival.y };
  vi.stubGlobal("requestAnimationFrame", () => 0);
  try {
    return map(true);
  } finally {
    vi.unstubAllGlobals();
  }
}

const overlays = (more: Partial<ComponentProps<typeof MapOverlays>> = {}): string =>
  renderToStaticMarkup(
    createElement(MapOverlays, {
      ...mapProps(true),
      thread: {
        ocean: true,
        moment: { type: "ocean" },
        endMoment: () => undefined,
      },
      open: null,
      notice: false,
      onOpen: () => undefined,
      onMoved: () => undefined,
      onNoticeClose: () => undefined,
      ...more,
    }),
  );

const tabsLayer = layerOf(["tabbar"]) ?? Number.NaN;

describe("une fiche ouverte depuis la Carte passe devant les onglets", () => {
  it("la carte reste sous les onglets : on change d'onglet de partout", () => {
    expect(pageLayer(map(true), "map-home-ocean")).toBeLessThan(tabsLayer);
  });

  it("la fiche d'un rival, son bouton d'envoi et le voile qui la ferme sont devant", () => {
    const html = mapOnRival();
    for (const part of ["rival-sheet", "rival-raid", "dialog-backdrop"]) {
      expect(pageLayer(html, part), part).toBeGreaterThan(tabsLayer);
    }
  });

  it("le moment mis en scène passe devant les onglets", () => {
    staged.moment = { type: "ocean" };
    try {
      expect(pageLayer(map(true), "cut-moment")).toBeGreaterThan(tabsLayer);
    } finally {
      staged.moment = null;
    }
  });

  it("le moment attend que la fenêtre de la récolte automatique et la fiche soient fermées (G-18)", () => {
    const harvest = overlays({ notice: true });
    expect(harvest).toContain('data-testid="auto-harvest-notice"');
    expect(harvest).not.toContain('data-testid="cut-moment"');
    expect(overlays({ open: { type: "rise" } })).not.toContain('data-testid="cut-moment"');
    expect(overlays()).toContain('data-testid="cut-moment"');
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
