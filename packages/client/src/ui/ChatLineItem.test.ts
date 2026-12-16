import { CHAT_COMFORT } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ChatLine, HiddenLine } from "../game/chat";
import { ChatLineItem, HiddenList } from "./ChatLineItem";

const NOW = 1_800_000_000_000;
const LINE: ChatLine = {
  id: 7,
  slot: 2,
  name: "Ben",
  text: "Salut",
  at: NOW - 5000,
  mine: false,
  reported: false,
};

const line = (props: Partial<ChatLine>, full = false, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(ChatLineItem, {
      line: { ...LINE, ...props },
      lang,
      now: NOW,
      full,
      onAsk: () => undefined,
      onQuote: () => undefined,
    }),
  );

const list = (hidden: readonly HiddenLine[], lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(HiddenList, { hidden, lang, onAsk: () => undefined }));

describe("un message de la discussion (QV-14, QV-15)", () => {
  it("le message d'un autre : Répondre, Masquer, Signaler ; jamais Retirer", () => {
    const html = line({});
    expect(html).toContain("Répondre");
    expect(html).toContain('data-testid="chat-hide"');
    expect(html).toContain("Signaler");
    expect(html).not.toContain('data-testid="chat-take-back"');
    expect(line({}, false, "en")).toContain("Reply");
  });

  it("son propre message : Retirer avec les secondes qui restent, puis plus rien", () => {
    const left = CHAT_COMFORT.takeBackSeconds - 5;
    const html = line({ mine: true });
    expect(html).toContain(`Retirer · ${String(left)} s`);
    expect(html).not.toContain("Répondre");
    expect(html).not.toContain('data-testid="chat-hide"');
    expect(line({ mine: true }, false, "en")).toContain(`Take back · ${String(left)} s`);
    const late = line({ mine: true, at: NOW - CHAT_COMFORT.takeBackSeconds * 1000 });
    expect(late).not.toContain('data-testid="chat-take-back"');
  });

  it("la liste des masqués pleine : « Masquer » s'éteint et dit pourquoi (F-03)", () => {
    const html = line({}, true);
    expect(html).toMatch(/data-testid="chat-hide" disabled=""/);
    expect(html).toContain(`${String(CHAT_COMFORT.hideMax)} masqués au plus\u00a0: liste pleine`);
    expect(line({}, true, "en")).toContain("hidden at most: list full");
    expect(line({})).not.toContain('data-testid="chat-hide-why"');
    expect(line({ mine: true }, true)).not.toContain('data-testid="chat-hide-why"');
  });

  it("les gestes ne sont pas annoncés : le compte à rebours de « Retirer » se tait (F-11)", () => {
    expect(line({ mine: true })).toMatch(
      /<div[^>]*aria-live="off"[^>]*data-testid="chat-actions"[^>]*>.*chat-take-back/,
    );
  });
});

describe("la liste des joueurs masqués (QV-14)", () => {
  it("vide : rien à l'écran ; sinon chaque joueur avec « Ne plus masquer »", () => {
    expect(list([])).toBe("");
    const html = list([
      { slot: 4, name: "Eva" },
      { slot: 9, name: "Zed" },
    ]);
    expect(html).toContain("Joueurs masqués");
    expect(html).toContain("Eva");
    expect(html.match(/Ne plus masquer/g)).toHaveLength(2);
    expect(html).not.toContain('data-testid="chat-hide-full"');
    expect(list([{ slot: 4, name: "Eva" }], "en")).toContain("Unhide");
  });

  it("à la limite, elle dit comment en masquer un autre", () => {
    const full = Array.from({ length: CHAT_COMFORT.hideMax }, (_, slot) => ({
      slot,
      name: `N${String(slot)}`,
    }));
    const html = list(full);
    expect(html).toContain(`${String(CHAT_COMFORT.hideMax)} joueurs masqués au plus`);
    expect(html).not.toContain("{n}");
  });
});
