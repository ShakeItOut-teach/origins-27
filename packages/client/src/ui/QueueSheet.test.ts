import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { queueLegend } from "../game/cellLegend";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { walk } from "./heldHooks.fixture";
import { QueueSheet } from "./QueueSheet";

const NOW = Date.UTC(2026, 11, 7, 9, 0);

function queued(): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    boostMs: 0,
    startBoostMs: 0,
    tier: 4,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nucleus: 4 },
    construction: {
      organelle: "mitochondrion",
      toLevel: 4,
      endsAt: NOW + 1_800_000,
      durationMs: 1_800_000,
      helped: false,
    },
    buildQueue: [
      { organelle: "vacuole", toLevel: 7, paid: { sugar: 1200 * MICRO, bricks: 300 * MICRO } },
      { organelle: "mitochondrion", toLevel: 5, paid: { sugar: 2500 * MICRO, bricks: 0 } },
    ],
  };
}

const sheet = (state: PlayerState, onOrder: (order: Order) => boolean, lang: "fr" | "en" = "fr") =>
  createElement(QueueSheet, {
    state,
    lang,
    onOrder,
    onClose: () => undefined,
    returnFocus: () => null,
  });
const shown = (state: PlayerState, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(sheet(state, () => true, lang));

const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("la fiche de la file des chantiers (ADR 0179)", () => {
  it("montre chaque chantier dans l'ordre, en icônes et en chiffres (G-60)", () => {
    const html = shown(queued());
    expect(html).toMatch(/<ol[^>]*role="list"/);
    expect(html).toMatch(/<h2[^>]*>File des chantiers<\/h2>/);
    expect(seen(html.replace(/<h2[\s\S]*?<\/h2>/, ""))).not.toMatch(/[A-Za-zÀ-ÿ]{4,}/);
    const vacuole = html.indexOf('aria-label="Vacuole, vers le niveau 7"');
    expect(vacuole).toBeGreaterThan(-1);
    expect(vacuole).toBeLessThan(html.indexOf('aria-label="Mitochondrie, vers le niveau 5"'));
    expect(html.match(/aria-label="Fin vers /g)).toHaveLength(3);
    expect(html.match(/aria-label="Durée\u00A0: /g)).toHaveLength(2);
    expect(html.match(/data-icon="time"/g)).toHaveLength(3);
    expect(html.match(/data-icon="clock"/g)).toHaveLength(3);
    expect(html.match(/data-icon="(sugar|bricks)"/g)).toHaveLength(3);
  });

  it("son « ? » nomme toutes ses icônes, et aucune autre (G-60)", () => {
    const html = shown(queued());
    const icons = [...html.matchAll(/data-icon="([^"]+)"/g)]
      .map((one) => one[1] ?? "")
      .filter((icon) => !["help", "close"].includes(icon));
    const named = queueLegend(queued(), "fr").map((entry) => entry.id);
    for (const icon of icons) expect(named, icon).toContain(icon);
    for (const line of ["queue", "time", "clock", "sugar", "bricks", "boost", "remove"])
      expect(icons.includes(line), line).toBe(named.includes(line));
  });

  it("un seul bouton pour retirer, sur le dernier, et il dit que son prix est rendu", () => {
    const html = shown(queued());
    expect(html.match(/data-testid="unqueue"/g)).toHaveLength(1);
    expect(html).toMatch(
      /aria-label="Retirer Mitochondrie, niveau 5, de la file\s:\sson prix vous est rendu\."/u,
    );
  });

  it("ne passe pas le milieu de l'écran, et sa croix reste en haut quand elle défile (F-14, G-16)", () => {
    const css = readSheet("../ui/QueueSheet.css");
    expect(declared(css, ".sheet.queue-sheet", "max-height")).toBe(
      "calc(50dvh - var(--tabs-room, 0px))",
    );
    expect(shown(queued())).not.toContain("sheet-tall");
    const head = ".queue-sheet-head:not(:has(.legend))";
    expect(declared(css, head, "position")).toBe("sticky");
    expect(declared(css, head, "background")).toBe("var(--panel)");
  });

  it("à l'ordinateur, elle garde la largeur commune des fiches de côté : elle ne couvre pas la page (G-16)", () => {
    expect(readSheet("../ui/QueueSheet.css")).not.toMatch(
      /\.queue-veil\s*\{[^}]*grid-template-columns/,
    );
  });

  it("se lit en anglais", () => {
    const html = shown(queued(), "en");
    expect(html).toContain(">Worksite queue</h2>");
    expect(html).toContain("Remove Mitochondrion, level 5, from the queue");
    expect(html).toContain('aria-label="Done around ');
  });

  it("retire le dernier chantier quand on touche le bouton", () => {
    const sent: Order[] = [];
    const dialog = QueueSheet({
      state: queued(),
      lang: "fr",
      onOrder: (order) => {
        sent.push(order);
        return true;
      },
      onClose: () => undefined,
      returnFocus: () => null,
    });
    const inside = (dialog.props as { children: (titleId: string) => ReactNode }).children("t");
    const buttons = walk(inside).filter(({ type }) => type === "button");
    expect(buttons).toHaveLength(1);
    (buttons[0]?.props as { readonly onClick?: () => void }).onClick?.();
    expect(sent).toEqual([{ type: "unqueue" }]);
  });
});
