import { enAddress, frAddress } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ComponentProps, ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddressWait } from "./AddressWait";
import { Voice } from "./Voice";
import { AddressMoveSheet } from "./AddressMoveSheet";
import type { AddressView } from "./AddressMoveSheet";
import type { OnDemand } from "./OnDemand";
import { AddressMoveSheet as AddressMoveOnDemand } from "./OnDemandViews";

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
    expect(html).toContain("data-front");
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

  it("trop tard : le même chemin, et le jeu d'ici reste ouvert", () => {
    const html = render({ kind: "failed", reason: "expired", back: BACK });
    expect(html).toContain(`href="${BACK}"`);
    expect(html).toContain("address-continue");
  });

  it("restée à l'ancienne adresse : on peut relancer le déménagement", () => {
    const html = render({ kind: "stay" });
    expect(html).toContain("Votre partie est restée ici");
    expect(html).toContain("Emporter ma partie");
  });

  it("le serveur n'a pas dit où est la partie : seulement réessayer", () => {
    const html = render({ kind: "unreachable" });
    expect(html).toContain("Votre partie est gardée");
    expect(html).toContain("address-retry");
    expect(html).not.toContain("address-continue");
    expect(html).not.toContain("href=");
  });
});

describe("l'attente pendant le transfert", () => {
  it("dit que la partie est en route, sans bouton, et se lit à voix haute", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = renderToStaticMarkup(createElement(AddressWait, { lang, Voice }));
      const texts = lang === "fr" ? frAddress : enAddress;
      expect(html).toContain('data-testid="address-wait"');
      expect(html).toContain('role="status"');
      expect(html).toContain(texts["address.wait.title"]);
      expect(html).not.toContain("<button");
    }
  });
});

describe("la fenêtre du déménagement, avant que son morceau ne soit là", () => {
  afterEach(() => {
    vi.doUnmock("./AddressMoveSheet");
  });

  const onDemand = (view: AddressView, lang: "fr" | "en" = "fr") => {
    const action = (): void => undefined;
    const props = { view, lang, onRetry: action, onMoveAgain: action } as const;
    const element = AddressMoveOnDemand(props) as ReactElement<
      ComponentProps<typeof OnDemand<ComponentProps<typeof AddressMoveSheet>>>
    >;
    return { part: element.props.part, html: () => renderToStaticMarkup(element) };
  };

  it("la fenêtre injoignable n'est jamais un écran vide ; les autres ne recouvrent pas le jeu", async () => {
    vi.doMock("./AddressMoveSheet", () => {
      throw new Error("morceau absent");
    });
    const alone = onDemand({ kind: "unreachable" });
    const over = onDemand({ kind: "moved" });
    expect(over.html()).toContain("data-sheet-wait");
    expect(alone.html()).toContain('data-testid="on-demand-wait"');
    await alone.part.start();
    expect(alone.html()).toContain('data-testid="on-demand-failed"');
    expect(alone.html()).toContain('data-testid="on-demand-retry"');
    expect(alone.html()).not.toContain("dialog-backdrop");
    expect(alone.html()).toContain("Elle est gardée");
    expect(alone.html()).not.toContain("Cette planche");
    expect(onDemand({ kind: "unreachable" }, "en").html()).toContain("It is safe");
    expect(over.html()).toContain("Cette planche");
    expect(over.html()).toContain("dialog-backdrop");
  });
});
