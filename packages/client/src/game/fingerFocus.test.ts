import { describe, expect, it } from "vitest";
import { focusUntilTouched } from "./fingerFocus";
import type { FocusedButton } from "./fingerFocus";

class FakeButton extends EventTarget implements FocusedButton {
  focused = false;
  readonly focus = (): void => {
    this.focused = true;
  };
  readonly blur = (): void => {
    this.focused = false;
  };
}

describe("le focus donné par la page, rendu au doigt", () => {
  it("donné tout de suite ; le doigt posé le retire, pour que le toucher le redonne sans contour", () => {
    const button = new FakeButton();
    focusUntilTouched(button);
    expect(button.focused).toBe(true);
    button.dispatchEvent(new Event("pointerdown"));
    expect(button.focused).toBe(false);
    button.focus();
    button.dispatchEvent(new Event("pointerdown"));
    expect(button.focused).toBe(true);
  });

  it("le bouton parti, plus rien n'écoute", () => {
    const button = new FakeButton();
    focusUntilTouched(button)();
    button.dispatchEvent(new Event("pointerdown"));
    expect(button.focused).toBe(true);
  });
});
