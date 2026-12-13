import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AutoHarvestSwitch } from "./AutoHarvestSwitch";

/**
 * La récolte automatique, sous la goutte (ADR 0097) : un interrupteur qui dit en mots ce qu'il
 * fait et dans quel état il est, et dessous, ce que font les cellules dans cet état.
 */
const props = (on: boolean, lang: "fr" | "en" = "fr") => ({
  lang,
  on,
  news: false,
  onToggle: () => undefined,
});
const html = (on: boolean, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(AutoHarvestSwitch, props(on, lang)));

/** Le texte que l'on voit : tout ce qui n'est ni balise ni attribut. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

/** Le premier bouton rendu, cherché dans l'arbre du composant. */
function firstButton(node: ReactNode): { onClick: () => void } | null {
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return null;
  if (node.type === "button" && node.props.onClick) return { onClick: node.props.onClick };
  const children = node.props.children;
  for (const child of Array.isArray(children) ? (children as ReactNode[]) : [children]) {
    const found = firstButton(child);
    if (found) return found;
  }
  return null;
}

/** La zone que le lecteur d'écran annonce, cherchée dans l'arbre du composant. */
function liveZone(node: ReactNode): { key: string | null; props: { children?: ReactNode } } | null {
  if (!isValidElement<{ children?: ReactNode; "aria-live"?: string }>(node)) return null;
  if (node.props["aria-live"] !== undefined) return { key: node.key, props: node.props };
  const children = node.props.children;
  for (const child of Array.isArray(children) ? (children as ReactNode[]) : [children]) {
    const found = liveZone(child);
    if (found) return found;
  }
  return null;
}

describe("la récolte automatique dit ce qu'elle fait (demande du propriétaire, 13/12/2026)", () => {
  it("activée : son nom et son état sont écrits, et ce que font les cellules", () => {
    const markup = html(true);
    expect(markup).toContain('role="switch"');
    expect(markup).toContain('aria-checked="true"');
    expect(seen(markup)).toContain("Récolte automatique");
    expect(seen(markup)).toContain("Activée");
    expect(seen(markup)).toContain(
      "Après chaque récolte, vos cellules repartent seules chercher la ressource qui manque le plus à votre cellule, au plus près, tant qu’il reste énergie et place.",
    );
  });

  it("désactivée : les cellules restent à la maison après une récolte", () => {
    const markup = html(false);
    expect(markup).toContain('aria-checked="false"');
    expect(seen(markup)).toContain("Désactivée");
    expect(seen(markup)).toContain("Après une récolte, vos cellules restent à la maison.");
    expect(seen(markup)).not.toContain("repartent seules");
  });

  it("se lit en anglais", () => {
    expect(seen(html(true, "en"))).toContain("Automatic harvest");
    expect(seen(html(true, "en"))).toContain("On");
    expect(seen(html(false, "en"))).toContain("After a harvest, your cells stay at home.");
  });

  it("la phrase dessous est annoncée quand l'état change", () => {
    expect(html(true)).toMatch(/<p[^>]*aria-live="polite"[^>]*><span[^>]*>Après chaque récolte/);
  });

  it("la zone annoncée reste la même ; seule la phrase dedans change (2e relecture)", () => {
    const zones = [true, false].map((on) => liveZone(AutoHarvestSwitch(props(on))));
    const [on, off] = zones;
    expect(on?.key).toBeNull();
    expect(off?.key).toBeNull();
    const line = (zone: ReturnType<typeof liveZone> | undefined) =>
      isValidElement(zone?.props.children) ? zone.props.children.key : undefined;
    expect(line(on)).toBe("on");
    expect(line(off)).toBe("off");
  });

  it("un toucher demande l'état contraire", () => {
    const asked: boolean[] = [];
    for (const on of [true, false]) {
      const tree = AutoHarvestSwitch({
        ...props(on),
        onToggle: (next) => {
          asked.push(next);
        },
      });
      firstButton(tree)?.onClick();
    }
    expect(asked).toEqual([false, true]);
  });
});
