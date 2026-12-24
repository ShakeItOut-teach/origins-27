import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SeasonDay } from "./SeasonDay";

const DAY = 86_400_000;

function line(tier: number, lang: "fr" | "en"): string {
  const base = createPlayer(1, 0, 2 * DAY + 1000);
  const html = renderToStaticMarkup(createElement(SeasonDay, { state: { ...base, tier }, lang }));
  const text = /data-testid="season-day"[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? "";
  return text.replace(/<[^>]+>/g, "");
}

describe("la première ligne de l'en-tête (ADR 0138)", () => {
  it("le nom de la zone, puis le jour en icône et en chiffre (G-60) ; « Jour 3 » à voix haute", () => {
    expect(line(6, "fr")).toBe("Abysses3");
    expect(line(6, "en")).toBe("Abyss3");
    const html = renderToStaticMarkup(
      createElement(SeasonDay, {
        state: { ...createPlayer(1, 0, 2 * DAY + 1000), tier: 6 },
        lang: "fr",
      }),
    );
    expect(html).toContain('aria-label="Jour 3"');
    expect(html).toContain('data-icon="day"');
  });

  it("avant l'océan, le jour seul, sans zone", () => {
    expect(line(1, "fr")).toBe("3");
    expect(line(1, "en")).toBe("3");
  });
});

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

describe("l'en-tête sur une seule ligne à 375 px", () => {
  it("la ligne du jour va jusqu'aux boutons présents, pas jusqu'à quatre boutons supposés", () => {
    const css = disk.readFileSync(new URL("./SeasonDay.css", import.meta.url), "utf8");
    const rule = /\n\.season-day \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("var(--top-buttons, 2)");
    expect(rule).not.toContain("4 * 44px");
  });

  it("à 320 px, trois repères et un compte : la zone cède sa place au jour, encore dite (ADR 0177)", () => {
    const css = disk.readFileSync(new URL("./SeasonDay.css", import.meta.url), "utf8");
    const narrow = css.slice(css.indexOf("@media (max-width: 340px)"));
    expect(narrow).toMatch(/has-count\)\s*\.season-zone \{[^}]*position: absolute;/);
    expect(narrow).not.toContain("display: none");
  });

  it("les pastilles gardent le pas le plus serré de l'échelle, dedans comme dehors", () => {
    const css = disk.readFileSync(new URL("./Counters.css", import.meta.url), "utf8");
    const rule = /\n\.counter \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("padding: 0 var(--space-1);");
    expect(rule).toContain("gap: var(--space-1);");
  });

  it("la zone coupée garde l'accent de ses capitales par un pas de l'échelle (T1-318, G-42)", () => {
    const css = disk.readFileSync(new URL("./SeasonDay.css", import.meta.url), "utf8");
    const rule = /\n\.season-zone \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("padding-block: var(--space-1);");
    expect(rule).toContain("text-overflow: ellipsis;");
    // L'interligne reste celui de l'étiquette (1), posé par `.season-day`.
    expect(rule).not.toContain("line-height");
  });
});
