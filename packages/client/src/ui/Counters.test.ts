import { createPlayer } from "@o27/core";
import { BALANCE } from "@o27/data";
import type * as React from "react";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import { Counter, Counters } from "./Counters";
import { HeroPurse, HeroPurseSheets } from "./OnDemandViews";
import { propsOf } from "./heldHooks.fixture";
import { growing } from "./heroGrowth.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const props = {
  state: createPlayer(1, 0, 1000),
  lang: "fr" as const,
  t: (key: Parameters<typeof translate>[1]) => translate("fr", key),
  ids: ["sugar"] as const,
  energy: false,
  power: false,
  fullFlash: 0,
  attack: null,
  purse: {
    place: { tab: "cell", rubric: "slide" },
    send: () => ({ ok: false, error: "locked" }) as const,
    onGo: () => undefined,
  },
} as const;

afterEach(() => {
  countGesturesOn(null);
  vi.unstubAllGlobals();
});

describe("un compteur de ressource qu'on touche (ADR 0098)", () => {
  it("ouvre la fiche de sa ressource et compte le geste `resourceSheet` (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const opened: string[] = [];
    const button: unknown = Counter({ id: "sugar", props, onOpen: (id) => opened.push(id) });
    if (!isValidElement<{ onClick: () => void }>(button)) throw new Error("pas un bouton");
    button.props.onClick();
    expect(opened).toEqual(["sugar"]);
    expect(pendingGestures(shelf)).toEqual({ resourceSheet: 1 });
  });
});

describe("la bande de l'attaque dans la barre (ADR 0102, choix 14A et 15A)", () => {
  const bar = (attack: number | null) =>
    renderToStaticMarkup(createElement(Counters, { ...props, ids: ["sugar"], attack }));

  it("une attaque annoncée : la bande dans la barre, et le filet épais", () => {
    const html = bar(1000 + 312_000);
    expect(html).toMatch(
      /<header class="counters">[\s\S]*data-testid="attack-band"[\s\S]*<\/header>/,
    );
    expect(html).toContain('class="alarm is-attack"');
  });

  it("sans attaque : ni bande ni filet", () => {
    const html = bar(null);
    expect(html).not.toContain("attack-band");
    expect(html).not.toContain("alarm");
  });
});

describe("la languette sous les ressources (ADR 0207)", () => {
  const bar = (amber: number) => {
    vi.stubGlobal("window", new EventTarget());
    const live = mountLive(Counters, { ...props, state: growing({ amber }) });
    return {
      tongue: () => propsOf(live.tree(), HeroPurse),
      sheets: () => propsOf(live.tree(), HeroPurseSheets),
    };
  };

  it("l'en-tête porte la languette et sa fiche dès qu'il y a de l'ambre", () => {
    const { tongue, sheets } = bar(5);
    expect(sheets()).toBeNull();
    tongue()?.onOpen();
    expect(sheets()?.open).toBe("list");
  });

  it("sans ambre ni héros, rien", () => {
    const { tongue, sheets } = bar(0);
    expect(tongue()).toBeNull();
    expect(sheets()).toBeNull();
  });
});

describe("la jauge d'énergie pendant la première heure (ADR 0246)", () => {
  const drawn = (state: typeof props.state) =>
    renderToStaticMarkup(createElement(Counters, { ...props, energy: true, state }));

  it("ne promet aucun prochain point : elle se remplit d'un coup", () => {
    const born = { ...props.state, energy: 5 };
    expect(drawn(born)).toContain("counter-energy");
    expect(drawn(born)).not.toContain("energy-next");
  });

  it("l'heure passée, le prochain point s'écrit de nouveau, sauf jauge pleine", () => {
    const later = { ...props.state, energy: 5, now: props.state.energyAt };
    expect(drawn(later)).toContain("energy-next");
    expect(drawn({ ...later, energy: BALANCE.energy.max })).not.toContain("energy-next");
  });
});
