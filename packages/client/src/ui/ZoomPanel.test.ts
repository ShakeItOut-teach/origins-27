import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createPinchSetting } from "../game/pinch";
import { ZoomEntry, ZoomPanel } from "./ZoomPanel";

/** La fiche « Zoom » de « Ma partie », dans l'application installée (ADR 0088). */
const render = (allowed: boolean): string => {
  const setting = createPinchSetting(null, true, () => undefined);
  if (allowed) setting.set(true);
  return renderToStaticMarkup(createElement(ZoomPanel, { lang: "fr", setting }));
};

describe("l'entrée « Zoom » de « Ma partie »", () => {
  const entry = (installed: boolean): string =>
    renderToStaticMarkup(
      createElement(ZoomEntry, {
        lang: "fr",
        onOpen: () => undefined,
        setting: createPinchSetting(null, installed, () => undefined),
      }),
    );

  it("seulement dans l'application installée", () => {
    expect(entry(true)).toContain('data-testid="menu-zoom"');
    expect(entry(false)).toBe("");
  });
});

describe("la fiche « Zoom »", () => {
  it("à l'installation, le zoom est coupé, et le bouton le dit", () => {
    const html = render(false);
    expect(html).toMatch(/aria-pressed="false"[^>]*data-testid="zoom-toggle"[^>]*>Coupé</);
    expect(html).toContain("Rallumez-le ici");
  });

  it("rallumé, le bouton dit « Activé »", () => {
    expect(render(true)).toMatch(/aria-pressed="true"[^>]*data-testid="zoom-toggle"[^>]*>Activé</);
  });
});
