import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AddressMoveSheet } from "./AddressMoveSheet";
import type { AddressView } from "./AddressMoveSheet";

const BACK = "https://origins-27.pages.dev/#demenagement-annule=abc";
const render = (view: AddressView, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(AddressMoveSheet, {
      view,
      lang,
      onRetry: () => undefined,
      onMoveAgain: () => undefined,
    }),
  );

/** La fenêtre du déménagement (ADR 0132) : ce qu'elle dit, et le geste qu'elle propose. */
describe("la fenêtre du déménagement", () => {
  it("la partie a suivi : la nouvelle adresse, et quoi rallumer", () => {
    const html = render({ kind: "moved" });
    expect(html).toContain("Origins\u00a027 a une nouvelle adresse");
    expect(html).toContain("origins27.com");
    expect(html).toContain("address.moved.again");
    expect(html).not.toContain("address-back");
    expect(render({ kind: "moved" }, "en")).toContain("Origins 27 has a new address");
  });

  it("une vraie partie déjà ouverte ici : le chemin vers l'ancienne adresse", () => {
    const html = render({ kind: "failed", reason: "conflict", back: BACK });
    expect(html).toContain("Une autre partie est déjà ouverte");
    expect(html).toContain(`href="${BACK}"`);
    expect(html).toContain("Retrouver ma partie");
    expect(html).toContain("address-continue");
  });

  it("trop tard : le même chemin ; pas de réseau : réessayer d'abord", () => {
    expect(render({ kind: "failed", reason: "expired", back: BACK })).toContain(`href="${BACK}"`);
    const network = render({ kind: "failed", reason: "network", back: null });
    expect(network).toContain("address-retry");
    expect(network).not.toContain("href=");
  });

  it("restée à l'ancienne adresse : on peut relancer le déménagement", () => {
    const html = render({ kind: "stay" });
    expect(html).toContain("Votre partie est restée ici");
    expect(html).toContain("Emporter ma partie");
  });

  it("le serveur n'a pas dit où est la partie : seulement réessayer", () => {
    const html = render({ kind: "unreachable" });
    expect(html).toContain("address-retry");
    expect(html).not.toContain("address-continue");
  });
});
