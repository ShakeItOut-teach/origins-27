import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { BuildQueue } from "./BuildQueue";

const paid = { sugar: 0, bricks: 0 };
const queued = (): PlayerState => ({
  ...createPlayer(7, 0, 1000),
  tier: 4,
  buildQueue: [
    { organelle: "vacuole", toLevel: 7, paid },
    { organelle: "mitochondrion", toLevel: 5, paid },
  ],
});

const shown = (state: PlayerState, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(BuildQueue, { state, lang, onUnqueue: () => undefined }));

const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

const node = globalThis as unknown as {
  process: {
    getBuiltinModule: (name: "node:fs") => {
      readFileSync: (path: URL, encoding: "utf8") => string;
    };
  };
};
const sheet = (name: string): string =>
  node.process
    .getBuiltinModule("node:fs")
    .readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

describe("la file des chantiers, une rangée sous la lame (ADR 0179)", () => {
  it("n'existe pas quand rien n'attend", () => {
    expect(shown(createPlayer(7, 0, 1000))).toBe("");
  });

  it("un seul bouton : une gravure et son niveau visé par chantier, dans l'ordre, sans un mot", () => {
    const html = shown(queued());
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('aria-haspopup="dialog"');
    expect([...html.matchAll(/<img[^>]*organite-([a-z]+)\.webp/g)].map((one) => one[1])).toEqual([
      "vacuole",
      "mitochondrion",
    ]);
    expect(seen(html).trim()).toBe("7 5");
  });

  it("il dit la file et chaque chantier à voix haute, en français et en anglais", () => {
    expect(shown(queued())).toContain(
      'aria-label="File des chantiers. Vacuole, vers le niveau 7. Mitochondrie, vers le niveau 5"',
    );
    expect(shown(queued(), "en")).toContain('aria-label="Worksite queue. ');
  });

  it("fermée au départ : la fiche n'est pas là", () => {
    expect(shown(queued())).not.toContain('data-testid="build-queue"');
  });

  it("aucune hauteur à elle : elle prend celle de la rangée, donc rien ne pousse la lame", () => {
    expect(declared(sheet("BuildQueue.css"), ".queue-strip", "height")).toBe("100%");
    expect(declared(sheet("BuildQueue.css"), ".queue-round", "height")).toBe("100%");
  });

  it("sur un petit écran, une icône qui se tait quitte aussi la légende du « ? » (G-60)", () => {
    const together = (name: string, icon: string, line: string): void => {
      const quiet = /([^{}]+)\{\s*display: none;/.exec(sheet(name))?.[1] ?? "";
      expect(quiet, name).toContain(icon);
      expect(quiet, name).toContain(`[data-legend="${line}"]`);
    };
    together("BuildQueue.css", ".queue-strip:has(> :nth-child(5)) > .line-icon", "queue");
    together("NextStep.css", ".next-step .fact:has(.fact-level) .line-icon", "levelUp");
  });
});
