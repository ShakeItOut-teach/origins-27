import { PIGMENT_HUES } from "@o27/data";
import type { WaterId } from "@o27/data";
import { PORTRAIT_TINTS, cellTint } from "../cell/plate";

type Tint = keyof typeof PORTRAIT_TINTS;

function css(hue: number, tint: Tint): string {
  return `#${cellTint(hue, PORTRAIT_TINTS[tint]).toString(16).padStart(6, "0")}`;
}

function waterTints(water: WaterId): readonly [string, string, string] {
  if (water === "night") return ["var(--cut-water-3)", "var(--cut-water-2)", "var(--cut-water-1)"];
  const hue = PIGMENT_HUES[water];
  return [css(hue, "shallow"), css(hue, "middle"), css(hue, "deep")];
}

export function portraitTints(hue: number, water: WaterId): Readonly<Record<string, string>> {
  const [shallow, middle, deep] = waterTints(water);
  return {
    "--portrait-line": css(hue, "line"),
    "--portrait-pale": css(hue, "pale"),
    "--portrait-armour": css(hue, "armour"),
    "--portrait-wash": css(hue, "wash"),
    "--portrait-shallow": shallow,
    "--portrait-middle": middle,
    "--portrait-deep": deep,
  };
}
