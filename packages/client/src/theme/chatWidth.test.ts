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

  it("le champ et « Envoyer » se partagent la place qui manque", () => {
    const share = declared(form, ".chat-form .button", "flex-basis");
    expect(declared(form, ".chat-form textarea", "flex")).toBe(`1 1 ${String(share)}`);
    expect(declared(form, ".chat-form .button", "min-width")).toBe("auto");
  });

  it("un nom large passe à la ligne, l'heure reste entière", () => {
    expect(declared(line, ".chat-head strong", "overflow-wrap")).toBe("anywhere");
    expect(declared(line, ".chat-head span", "flex")).toBe("none");
  });
});
