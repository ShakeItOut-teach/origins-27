import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { NameView } from "../game/naming";
import type { Lang } from "../game/text";
import type { Naming } from "../game/useNaming";
import { NameNote } from "./NameNote";

const NOW = 5_000_000;

const note = (view: NameView, isChanged = false, lang: Lang = "fr"): string => {
  const naming = { view, isChanged, isQuiet: false } as Naming;
  return renderToStaticMarkup(
    createElement(NameNote, { lang, naming, now: NOW, children: "rien" }),
  );
};

describe("un nom retiré par un gardien", () => {
  it("se dit à la place de la date, avec la suite", () => {
    const view = { status: "known", nextAt: null, isWithdrawn: true } as const;
    expect(note(view)).toBe(
      "<strong>Votre nom a été retiré</strong><span>Choisissez-en un autre.</span>",
    );
    expect(note(view, false, "en")).toContain("Your name was withdrawn");
  });

  it("un nom tout juste choisi, ou rien de retiré : la phrase n'y est pas", () => {
    const chosen = { status: "known", nextAt: NOW + 1000, isWithdrawn: true } as const;
    expect(note(chosen, true)).toContain("Nom changé");
    expect(note(chosen, true)).not.toContain("retiré");
    expect(note({ status: "known", nextAt: null })).toBe("rien");
  });
});
