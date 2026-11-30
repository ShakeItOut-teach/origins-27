import { describe, expect, it } from "vitest";
import { FOCUSABLE, dialogKey, firstFocus, tabTarget } from "./dialogFocus";

describe("le premier élément qui reçoit le focus d'un dialogue", () => {
  it("l'élément que l'appelant désigne passe avant tout", () => {
    expect(firstFocus("choisir", ["fermer", "choisir"], "dialogue")).toBe("choisir");
  });

  it("sinon, le premier élément focalisable", () => {
    expect(firstFocus(null, ["fermer", "choisir"], "dialogue")).toBe("fermer");
  });

  it("sinon, le dialogue lui-même", () => {
    expect(firstFocus(null, [], "dialogue")).toBe("dialogue");
  });
});

describe("où va Tab dans un dialogue", () => {
  it("depuis le dernier élément, Tab revient au premier", () => {
    expect(tabTarget(2, 3, false)).toBe(0);
  });

  it("depuis le premier élément, Maj+Tab va au dernier", () => {
    expect(tabTarget(0, 3, true)).toBe(2);
  });

  it("au milieu, le navigateur fait son travail", () => {
    expect(tabTarget(1, 3, false)).toBeNull();
    expect(tabTarget(1, 3, true)).toBeNull();
    expect(tabTarget(0, 3, false)).toBeNull();
    expect(tabTarget(2, 3, true)).toBeNull();
  });

  it("depuis le dialogue lui-même, Tab va au premier, Maj+Tab au dernier", () => {
    expect(tabTarget(-1, 3, false)).toBe(0);
    expect(tabTarget(-1, 3, true)).toBe(2);
  });

  it("un seul élément : le focus y reste, dans les deux sens", () => {
    expect(tabTarget(0, 1, false)).toBe(0);
    expect(tabTarget(0, 1, true)).toBe(0);
  });

  it("aucun élément : le focus reste sur le dialogue", () => {
    expect(tabTarget(-1, 0, false)).toBe(-1);
    expect(tabTarget(-1, 0, true)).toBe(-1);
  });
});

describe("ce que fait une touche dans un dialogue", () => {
  it("Échap ferme ce qui se ferme", () => {
    expect(dialogKey("Escape", true)).toBe("close");
  });

  it("Échap ne ferme pas un dialogue où le joueur doit choisir", () => {
    expect(dialogKey("Escape", false)).toBeNull();
  });

  it("Tab tourne dans le dialogue, qu'il se ferme ou non", () => {
    expect(dialogKey("Tab", true)).toBe("tab");
    expect(dialogKey("Tab", false)).toBe("tab");
  });

  it("les autres touches ne le concernent pas", () => {
    expect(dialogKey("Enter", true)).toBeNull();
    expect(dialogKey("a", false)).toBeNull();
  });
});

describe("ce qui peut recevoir le focus", () => {
  it("écarte ce qui est éteint ou retiré du parcours au clavier", () => {
    expect(FOCUSABLE).toContain("button:not([disabled])");
    expect(FOCUSABLE).toContain(':not([tabindex="-1"])');
  });
});
