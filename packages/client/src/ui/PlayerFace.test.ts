import { PLAIN_PORTRAIT } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ComponentProps } from "react";
import type * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { networkLine } from "../game/network.fixture";
import { NO_LOOK } from "../game/playerLook";
import type { PlayerLook } from "../game/playerLook";
import { CutArt } from "./CutArt";
import { forgetHooks, playEffects, propsOf, renderHeld } from "./heldHooks.fixture";
import { PlayerFace } from "./PlayerFace";
import type { Portrait } from "./Portrait";

vi.mock("react", async (original) => {
  const { heldHooks } = await import("./heldHooks.fixture");
  return { ...(await original<typeof React>()), ...heldHooks };
});

type Drawn = ComponentProps<typeof Portrait>;

const LOOK: PlayerLook = { ...PLAIN_PORTRAIT, figure: "heros-megalodon", hue: 40, seed: 12 };

function drawn(look: PlayerLook): Drawn {
  const node = renderHeld(PlayerFace, { look, size: "icon" });
  if (!isValidElement<Drawn>(node)) throw new Error("un portrait attendu");
  return node.props;
}

const art = (value: ComponentProps<typeof CutArt>["art"]): string =>
  renderToStaticMarkup(createElement(CutArt, { art: value, size: "icon" }));

beforeEach(forgetHooks);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("le visage d'un joueur (ADR 0193)", () => {
  it("une tête qui ne vient pas laisse la cellule du joueur, pas un trou", () => {
    const first = drawn(LOOK);
    expect(first.figure).toBe("heros-megalodon");
    first.onMissing?.("heros-megalodon");
    expect(drawn(LOOK)).toMatchObject({ figure: "cell", hue: 40, seed: 12 });
  });

  it("une autre figure choisie depuis est essayée à son tour", () => {
    drawn(LOOK).onMissing?.("heros-megalodon");
    expect(drawn({ ...LOOK, figure: "tyrannosaur" }).figure).toBe("tyrannosaur");
  });

  it("une tête qui manquait est redemandée quand le réseau revient", () => {
    const line = networkLine();
    drawn(LOOK);
    playEffects();
    expect(line.heard()).toBe(0);
    drawn(LOOK).onMissing?.("heros-megalodon");
    expect(drawn(LOOK).figure).toBe("cell");
    playEffects();
    line.back();
    expect(drawn(LOOK).figure).toBe("heros-megalodon");
    playEffects();
    expect(line.heard()).toBe(0);
    drawn(LOOK).onMissing?.("heros-megalodon");
    drawn(LOOK);
    playEffects();
    expect(line.heard()).toBe(1);
    forgetHooks();
    expect(line.heard()).toBe(0);
  });

  it("sans visage connu, un contour vide : ni cellule, ni tête", () => {
    expect(drawn(NO_LOOK)).toMatchObject({ figure: null, locked: true });
    expect(art(NO_LOOK)).not.toContain("<image");
  });
});

describe("l'image d'une cible (ADR 0193)", () => {
  it("un joueur a son portrait, le reste du monde sa gravure", () => {
    const face = propsOf(CutArt({ art: LOOK, size: "icon" }), PlayerFace);
    expect(face).toEqual({ look: LOOK, size: "icon" });
    expect(art("/monde/prey-soft.webp")).toMatch(
      /^<img [^>]*src="\/monde\/prey-soft\.webp" alt=""/,
    );
  });
});
