import { capacity, createPlayer } from "@o27/core";
import type { TextKey } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { formatShort, translate } from "../game/text";
import { Counters, ResourceCounter } from "./Counters";

const props = {
  state: { ...createPlayer(7, 0, 1000), tier: 4 },
  lang: "fr" as const,
  t: (key: TextKey) => translate("fr", key),
  ids: ["sugar", "bricks"] as const,
  rates: false,
  energy: true,
  taps: [],
  wall: 0,
  fullFlash: 0,
};

describe("un compteur de ressource (retour du 13/12/2026)", () => {
  it("dit ce que la réserve garde au plus", () => {
    const bar = renderToStaticMarkup(createElement(Counters, props));
    for (const id of props.ids) {
      const max = translate("fr", "counter.cap").replace(
        "{n}",
        formatShort(capacity(props.state, id), "fr"),
      );
      expect(bar).toContain(`data-testid="cap-${id}">${max}<`);
    }
  });

  it("est un bouton, qui ouvre la fiche de sa ressource", () => {
    const onOpen = vi.fn();
    const counter = ResourceCounter({ id: "bricks", props, onOpen }) as ReactElement<{
      type: string;
      onClick: () => void;
    }>;
    expect(isValidElement(counter)).toBe(true);
    expect(counter.type).toBe("button");
    expect(counter.props.type).toBe("button");
    counter.props.onClick();
    expect(onOpen).toHaveBeenCalledWith("bricks");
  });
});

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const src = new URL("../", import.meta.url);
const allCss = disk
  .readdirSync(src, { recursive: true })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => path.endsWith(".css"))
  .map((path) => disk.readFileSync(new URL(path, src), "utf8"))
  .join("\n");

/** La valeur de `top` dans la règle qui porte exactement ce sélecteur, où qu'elle soit écrite. */
const topOf = (selector: string): string => {
  const at = allCss.indexOf(`\n${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const body = allCss.slice(at, allCss.indexOf("}", at));
  return /\btop:\s*([^;]+);/.exec(body)?.[1] ?? "";
};

describe("dans l'océan, la barre des compteurs ne cache rien (4e relecture du gardien)", () => {
  it("les boutons et la règle des longitudes se placent sous la vraie hauteur de la barre", () => {
    // La barre a grandi d'un doigt (ADR 0098) : une position écrite en pixels resterait dessous.
    for (const selector of [
      ".lens-world .lens-pill",
      ".lens-world .lens-pill-events",
      ".lens-world .lens-pill.coords-go-open",
      ".coords-go-form",
      ".lens-world .lens-pill.map-filter-open",
      ".map-filter-panel",
    ]) {
      expect(topOf(selector), selector).toContain("var(--counters-ocean-room)");
    }
    expect(topOf(".world-ruler-column .world-ruler-label")).toContain("var(--counters-ocean-room)");
  });
});
