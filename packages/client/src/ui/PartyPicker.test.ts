import { createPlayer, partyOf } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PartyRows } from "./PartyPicker";

describe("le sélecteur de troupe", () => {
  const base = createPlayer(1, 0, 1000);
  const state = { ...base, troops: { ...partyOf(), hunter: 4, armored: 1 } };
  const rows = (remembered: boolean) =>
    renderToStaticMarkup(
      createElement(PartyRows, {
        state,
        lang: "fr",
        kept: { ...partyOf(), armored: 1 },
        setKept: () => undefined,
        party: { ...partyOf(), hunter: 4 },
        remembered,
        sent: () => true,
      }),
    );

  it("une ligne par sorte de cellule présente, avec le nombre qui part", () => {
    const html = rows(false);
    expect(html.match(/class="party-row"/g)).toHaveLength(2);
    expect(html).toContain('data-testid="party-hunter">4<');
    expect(html).toContain('data-testid="party-armored">0<');
  });

  it("dit quand la troupe proposée est celle de la dernière fois (QV-07)", () => {
    expect(rows(true)).toContain("Comme la dernière fois.");
    expect(rows(false)).not.toContain("Comme la dernière fois.");
  });
});
