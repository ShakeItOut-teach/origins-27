import { PLAIN_PORTRAIT } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ComponentProps } from "react";
import type * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_LOOK } from "../game/playerLook";
import type { PlayerLook } from "../game/playerLook";
import { CutArt } from "./CutArt";
import { forgetHooks, renderHeld } from "./heldHooks.fixture";
import { PlayerFace } from "./PlayerFace";
import type { Portrait } from "./Portrait";

vi.mock("react", async (original) => {
  const { heldHooks } = await import("./heldHooks.fixture");
  return { ...(await original<typeof React>()), useState: heldHooks.useState };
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

  it("sans visage connu, un contour vide : ni cellule, ni tête", () => {
    const html = art(NO_LOOK);
    expect(html).toContain("is-locked");
    expect(html).not.toMatch(/portrait-nucleus|<image/);
  });
});

describe("l'image d'une cible (ADR 0193)", () => {
  it("un joueur a son portrait, le reste du monde sa gravure, dans la même place", () => {
    const face = art(LOOK);
    expect(face).toMatch(/^<span class="cut-art"><svg class="portrait is-small"/);
    expect(face).not.toContain("<img");
    expect(art("/monde/prey-soft.webp")).toMatch(
      /^<img class="cut-art" src="\/monde\/prey-soft\.webp" alt=""/,
    );
  });
});
