import { expect, it, vi } from "vitest";
import { refocus } from "../game/refocus";
import { SYMBIOSOME } from "../game/tutorialMarks";
import { LensBack } from "./LensBack";

vi.mock("../game/refocus", () => ({ refocus: vi.fn() }));

it("revenir par la petite cellule rend le focus à la lame (F-11)", () => {
  const back = vi.fn();
  const button = LensBack({ label: "Revenir à la cellule", onBack: back });
  (button.props as { readonly onClick: () => void }).onClick();
  expect(back).toHaveBeenCalledOnce();
  expect(refocus).toHaveBeenCalledWith(SYMBIOSOME, { preventScroll: true });
});
