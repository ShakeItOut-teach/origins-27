import { describe, expect, it } from "vitest";
import { KIND_CLASS, pillButton, plainButton } from "./buttonKind";

describe("les sortes de bouton (G-10)", () => {
  it("chaque sorte a la classe que la charte lui donne, et deux sortes n'en partagent jamais", () => {
    expect(KIND_CLASS).toEqual({
      main: "button",
      quiet: "button-quiet",
      danger: "button-danger",
      icon: "glyph-button",
      link: "link-button",
    });
    expect(new Set(Object.values(KIND_CLASS)).size).toBe(Object.keys(KIND_CLASS).length);
  });

  it("un bouton en pilule tire sa classe et son data-kind de la même sorte", () => {
    expect(pillButton("quiet", "small")).toEqual({
      className: "button button-small button-quiet",
      "data-kind": "quiet",
    });
    expect(pillButton("main", "small")).toEqual({
      className: "button button-small",
      "data-kind": "main",
    });
    expect(pillButton("danger")).toEqual({
      className: "button button-danger",
      "data-kind": "danger",
    });
    expect(plainButton("icon")).toEqual({ className: "glyph-button", "data-kind": "icon" });
  });
});
