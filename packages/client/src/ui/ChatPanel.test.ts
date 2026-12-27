import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createCommunity } from "../game/community";
import { readSheet } from "../game/tokenSheet.fixture";
import { ChatPanel } from "./ChatPanel";

const community = createCommunity(
  () => Promise.reject(new Error("offline")),
  () => undefined,
);

describe("le compteur de signes de la discussion", () => {
  it("reste sur une ligne, en français et en anglais (G-35)", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = renderToStaticMarkup(createElement(ChatPanel, { lang, community, now: 0 }));
      expect(html).toContain(`>0\u00A0/\u00A0${String(BALANCE.alliance.chat.maxLength)}<`);
    }
  });
});

describe("le titre de la discussion", () => {
  it("écrit seulement là où aucun onglet ne le dit déjà (ADR 0172)", () => {
    const html = (titled?: boolean) =>
      renderToStaticMarkup(createElement(ChatPanel, { lang: "fr", community, now: 0, titled }));
    expect(html()).not.toContain("Discussion du banc");
    expect(html(true)).toContain("Discussion du banc");
  });
});

describe("le champ de la discussion", () => {
  it("est le champ commun du jeu (G-45, G-46)", () => {
    const html = renderToStaticMarkup(createElement(ChatPanel, { lang: "fr", community, now: 0 }));
    expect(html).toMatch(/<textarea [^>]*class="field field-area"/);
    expect(readSheet("../ui/ChatForm.css")).not.toMatch(/border|background|color|font|padding/);
  });
});
