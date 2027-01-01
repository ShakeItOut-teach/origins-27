import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PageFrame } from "../game/pageFrame";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type * as OnDemandViews from "./OnDemandViews";
import { ResearchView } from "./ResearchView";
import { RivalsView } from "./RivalsView";
import { SheetFrame } from "./SheetFrame";
import { TabPages } from "./TabPages";

vi.mock("./OnDemandViews", async (original) => ({
  ...(await original<typeof OnDemandViews>()),
  ...(await import("./DefenseView")),
}));

/**
 * L'en-tête des pages d'onglet disparaît de l'écran (demande du propriétaire du 15/12/2026 :
 * « Quelle terrible optimisation des espaces. », ADR 0128) : ni « Planche … », ni grand titre, ni
 * double filet, ni phrase en italique. Le titre reste lu à voix haute, et la page le garde pour nom.
 * Les fiches, elles, gardent leur titre.
 */
function player(): PlayerState {
  const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 12, organelles: { ...base.organelles, nucleus: 3, plasmid: 1 } };
}

const nothing: ReactNode = null;

function tabPage(place: Place): string {
  return renderToStaticMarkup(
    createElement(TabPages, {
      state: player(),
      lang: "fr",
      place,
      isNew: () => true,
      waiting: {},
      onRubric: () => undefined,
      onScene: () => undefined,
      news: { pending: false },
      announcing: false,
      community: null,
      feeds: { news: nothing, chat: nothing },
      incoming: nothing,
      onOrder: () => true,
      send: () => ({ ok: false as const, error: "locked" as const }),
      onOpenStore: () => undefined,
      onChests: () => undefined,
      onOpenOrganelle: () => undefined,
      stock: nothing,
      arrival: null,
    }),
  );
}

/** Le titre caché de la page : son identifiant et son texte, ou null. */
function heading(html: string): { readonly id: string | null; readonly text: string } | null {
  const tag = /<h2([^>]*)data-testid="page-title"[^>]*>([^<]*)<\/h2>/.exec(html);
  if (tag === null) return null;
  const id = /id="([^"]*)"/.exec(tag[0])?.[1] ?? null;
  return { id, text: tag[2] ?? "" };
}

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const appCss = disk.readFileSync(new URL("../theme/app.css", import.meta.url), "utf8");

describe("une page d'onglet commence par son contenu", () => {
  it("la défense : ni « Planche » ni grand titre à l'écran, le titre lu à voix haute", () => {
    const html = tabPage({ tab: "stories", rubric: "defense" });
    expect(html).not.toContain("Planche");
    expect(heading(html)?.text).toBe("Défense");
  });

  it("une fiche devenue page (le calendrier) : son titre caché lui donne son nom", () => {
    const html = tabPage({ tab: "map", rubric: "calendar" });
    expect(html).not.toContain("Planche");
    const title = heading(html);
    expect(title?.text).toBe(translate("fr", "label.calendar"));
    expect(title?.id).not.toBeNull();
    expect(html).toContain(`aria-labelledby="${title?.id ?? ""}"`);
  });

  it("les rivaux : plus de phrase d'en-tête avant la liste", () => {
    const html = renderToStaticMarkup(
      createElement(
        PageFrame.Provider,
        { value: true },
        createElement(RivalsView, { state: player(), lang: "fr", onOrder: () => true }),
      ),
    );
    expect(html).not.toContain("Vos voisins");
    expect(heading(html)?.text).toBe(translate("fr", "view.rivals"));
  });

  it("les évolutions : le titre caché, et le « ? » de la légende toujours là (G-60)", () => {
    const html = renderToStaticMarkup(
      createElement(ResearchView, {
        state: player(),
        lang: "fr",
        part: "cell",
        families: false,
        community: null,
        onOrder: () => undefined,
        onOpenStore: () => undefined,
      }),
    );
    expect(html).not.toContain("Planche");
    expect(heading(html)?.text).toBe(translate("fr", "research.title.cell"));
    expect(html).toContain('data-testid="legend-open"');
  });

  it("le titre d'une page n'est dessiné nulle part : il est lu, pas vu", () => {
    const rule =
      /(?:^|\}|\*\/)\s*\.page-title\s*(?:,\s*\.[\w-]+\s*)*\{([^}]*)\}/.exec(appCss)?.[1] ?? "";
    expect(rule).toContain("position: absolute");
    expect(rule).toContain("clip-path: inset(50%)");
  });
});

describe("une fiche garde son titre", () => {
  it("hors d'un onglet, la fiche montre son titre, sans titre caché", () => {
    const html = renderToStaticMarkup(
      createElement(SheetFrame, {
        title: "Quêtes du jour",
        testId: "sheet",
        closeLabel: "Fermer",
        onClose: () => undefined,
        children: null,
      }),
    );
    expect(html).toMatch(/<h2[^>]*>Quêtes du jour<\/h2>/);
    expect(heading(html)).toBeNull();
  });
});
