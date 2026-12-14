import { MAX_RELEASED_TIER } from "@o27/data";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { UpdatesEntry, UpdatesPanel } from "./UpdatesPanel";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const page = (lang: "fr" | "en", tier = MAX_RELEASED_TIER) =>
  renderToStaticMarkup(createElement(UpdatesPanel, { lang, tier }));

afterEach(() => {
  countGesturesOn(null);
});

describe("la page « Nouveautés » (ADR 0100, point 8)", () => {
  it("un titre par jour, sa date lisible par la machine, une liste de lignes", () => {
    const markup = page("fr");
    expect(markup).toContain(
      '<h3 class="updates-date"><time dateTime="2026-12-14">14 décembre 2026</time></h3>',
    );
    expect(markup).toMatch(/<ul class="updates-list"><li>/);
    expect(markup).toContain("restent immobiles");
  });

  it("se dit en anglais", () => {
    const markup = page("en");
    expect(markup).toContain("14 December 2026");
    expect(markup).toContain("stay still");
  });

  it("un débutant n'y lit pas ce qu'il n'a pas débloqué (règle F-03)", () => {
    expect(page("fr", 0)).not.toContain("cellule fille");
    expect(page("fr", MAX_RELEASED_TIER)).toContain("cellule fille");
  });

  it("l'entrée du menu ouvre la page et compte son ouverture (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const opened: string[] = [];
    const entry = UpdatesEntry({ lang: "fr", onOpen: (panel) => opened.push(panel) });
    if (!isValidElement<{ onClick: () => void }>(entry))
      throw new Error("l'entrée n'est pas un bouton");
    entry.props.onClick();
    expect(opened).toEqual(["updates"]);
    expect(pendingGestures(shelf)).toEqual({ updatesOpen: 1 });
  });
});
