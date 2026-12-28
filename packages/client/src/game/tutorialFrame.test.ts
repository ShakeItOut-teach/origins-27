import { describe, expect, it } from "vitest";
import { ALSO, FRAME, frameValue, moveAlso, moveFrame } from "./tutorialFrame";
import type { Framable } from "./tutorialFrame";

/** Un élément pour l'essai : ses marques. */
function element(): Framable & { readonly marks: Map<string, string> } {
  const marks = new Map<string, string>();
  return {
    marks,
    setAttribute: (name, value) => {
      marks.set(name, value);
    },
    removeAttribute: (name) => {
      marks.delete(name);
    },
  };
}

describe("le cadre du tuto posé sur l'élément lui-même (ADR 0092)", () => {
  it("un élément pas encore placé est rendu relatif, pour que le guide s'accroche à lui", () => {
    expect(frameValue("static")).toBe("anchor");
    expect(frameValue("absolute")).toBe("");
    expect(frameValue("relative")).toBe("");
    expect(frameValue("fixed")).toBe("");
  });

  it("la marque passe d'un élément à l'autre, puis s'en va quand plus rien n'est montré", () => {
    const first = element();
    const second = element();
    moveFrame(null, { element: first, position: "static" });
    expect(first.marks.get(FRAME)).toBe("anchor");
    moveFrame(first, { element: second, position: "absolute" });
    expect(first.marks.has(FRAME)).toBe(false);
    expect(second.marks.get(FRAME)).toBe("");
    moveFrame(second, null);
    expect(second.marks.has(FRAME)).toBe(false);
  });

  it("le même élément garde sa marque d'un passage à l'autre", () => {
    const same = element();
    moveFrame(null, { element: same, position: "relative" });
    moveFrame(same, { element: same, position: "relative" });
    expect(same.marks.get(FRAME)).toBe("");
  });

  it("encadré, un élément devenu relatif garde « anchor » : le guide ne saute pas ailleurs", () => {
    const same = element();
    moveFrame(null, { element: same, position: "static" });
    // Sa feuille le rend relatif : relu au passage suivant, il ne doit pas perdre la marque.
    moveFrame(same, { element: same, position: "relative" });
    expect(same.marks.get(FRAME)).toBe("anchor");
  });

  it("les autres choix possibles portent leur marque, et la perdent dès qu'ils n'en sont plus", () => {
    const [one, two, three] = [element(), element(), element()];
    const first = moveAlso(new Set<Framable>(), [one, two]);
    expect([one, two, three].map((each) => each.marks.has(ALSO))).toEqual([true, true, false]);
    const second = moveAlso(first, [two, three]);
    expect([one, two, three].map((each) => each.marks.has(ALSO))).toEqual([false, true, true]);
    moveAlso(second, []);
    expect([one, two, three].map((each) => each.marks.size)).toEqual([0, 0, 0]);
  });
});
