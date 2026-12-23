import { isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AutoHarvestNotice } from "./AutoHarvestNotice";

type Props = Parameters<typeof AutoHarvestNotice>[0];
const props = (extra: Partial<Props> = {}): Props => ({
  lang: "fr",
  onUnderstood: () => undefined,
  onClose: () => undefined,
  ...extra,
});
const html = (extra: Partial<Props> = {}): string =>
  renderToStaticMarkup(AutoHarvestNotice(props(extra)));

/** Le texte que l'on voit : tout ce qui n'est ni balise ni attribut. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

/** Le contenu de la fenêtre, tel que le dialogue le reçoit, avec ses deux identifiants. */
function inside(extra: Partial<Props> = {}): ReactNode {
  const dialog = AutoHarvestNotice(props(extra)) as ReactElement<{
    children: (titleId: string, textId: string) => ReactNode;
  }>;
  return dialog.props.children("titre", "texte");
}

/** Le premier élément de l'arbre qui porte la propriété demandée. */
function find(node: ReactNode, prop: string): Record<string, unknown> | null {
  if (!isValidElement<Record<string, unknown> & { children?: ReactNode }>(node)) return null;
  if (prop in node.props) return node.props;
  const children = node.props.children;
  for (const child of Array.isArray(children) ? (children as ReactNode[]) : [children]) {
    const found = find(child, prop);
    if (found) return found;
  }
  return null;
}

describe("la fenêtre de la récolte automatique dit ce qu'elle fait (ADR 0101)", () => {
  it("au centre sur un voile, avec les mots du propriétaire et la case « J'ai compris »", () => {
    const markup = html();
    expect(markup).toMatch(/^<div class="veil">/);
    expect(markup).toContain('role="dialog"');
    expect(markup).toMatch(/aria-describedby="[^"]+"/);
    expect(seen(markup)).toContain("Récolte automatique");
    expect(seen(markup)).toContain(
      "Récolte automatiquement pour vous. Attention, consomme l’énergie.",
    );
    expect(markup).toMatch(/<label[^>]*><input type="checkbox"(?![^>]*checked=)[^>]*>/);
    expect(seen(markup)).toContain("J’ai compris");
  });

  it("se ferme par la croix gravée, Échap ou le voile : pas de bouton « Fermer » écrit (G-17)", () => {
    const markup = html();
    expect(markup).toContain('data-testid="glyph-close"');
    expect(markup).toContain('aria-label="Fermer"');
    expect(markup).not.toMatch(/>\s*Fermer\s*</);
    expect(markup).not.toContain("×");
  });

  it("la phrase est celle qui décrit la fenêtre, lue à l'ouverture", () => {
    expect(find(inside(), "id")).toEqual(expect.objectContaining({ id: "titre" }));
    expect(renderToStaticMarkup(inside())).toContain('<p id="texte">Récolte automatiquement');
  });

  it("cocher ou décocher la case le dit à la récolte automatique", () => {
    const told: boolean[] = [];
    const box = find(inside({ onUnderstood: (understood) => told.push(understood) }), "onChange");
    const change = box?.onChange as (event: { target: { checked: boolean } }) => void;
    change({ target: { checked: true } });
    change({ target: { checked: false } });
    expect(told).toEqual([true, false]);
  });

  it("se lit en anglais", () => {
    expect(seen(html({ lang: "en" }))).toContain(
      "Harvests automatically for you. Careful: it uses energy.",
    );
    expect(seen(html({ lang: "en" }))).toContain("I understand");
  });
});

/** Les feuilles de style telles qu'elles sont écrites (les tests ne chargent pas le CSS). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

describe("jamais deux fenêtres l'une sur l'autre (G-18)", () => {
  it("« À savoir » du tuto se cache tant qu'une fenêtre est ouverte, et revient après", () => {
    const css = disk.readFileSync(new URL("./TutorialLayer.css", import.meta.url), "utf8");
    expect(css).toMatch(/body:has\(\.veil, \[role="menu"\]\) \.tuto-know \{\s*display: none;\s*\}/);
  });
});
