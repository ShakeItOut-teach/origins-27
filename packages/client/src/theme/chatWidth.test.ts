import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";

const edge = readSheet("../ui/EdgeTabs.css");
const form = readSheet("../ui/ChatForm.css");
const line = readSheet("../ui/ChatLine.css");

describe("la discussion d'alliance tient sur un petit téléphone", () => {
  it("ce qu'une page contient n'élargit pas sa colonne, jusque sous les icônes du bord", () => {
    expect(declared(edge, ".edge-body", "grid-template-columns")).toBe("minmax(0, 1fr)");
  });

  it("« Envoyer » se réduit à son mot avant que le champ ne rétrécisse", () => {
    expect(declared(form, ".chat-form textarea", "flex")).toBe("1");
    expect(declared(form, ".chat-form .button", "flex")).toBe("none");
    expect(declared(form, ".chat-form .button", "min-width")).toBe("auto");
  });

  it("un nom large passe à la ligne, l'heure reste entière", () => {
    expect(declared(line, ".chat-head strong", "overflow-wrap")).toBe("anywhere");
    expect(declared(line, ".chat-head span", "flex")).toBe("none");
  });

  it("le titre des joueurs masqués, sur deux lignes, garde l'interligne du texte (G-42)", () => {
    expect(declared(line, ".chat-hidden summary", "line-height")).toBe("1.35");
    expect(declared(line, ".chat-hidden summary", "min-height")).toBe("var(--touch)");
  });
});
