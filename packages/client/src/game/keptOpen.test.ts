import { createElement, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useKeptOpen } from "./keptOpen";

function leaveAndComeBack(): (string | null)[] {
  const seen: (string | null)[] = [];
  const Probe = () => {
    const [step, setStep] = useState(0);
    const [open, setOpen] = useKeptOpen<string>(step !== 2);
    seen[step] = open;
    if (step === 0) setOpen("menu");
    if (step < 3) setStep(step + 1);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return seen;
}

describe("ce qu'un écran a ouvert (G-18)", () => {
  it("ce qui est ouvert se ferme pour de bon quand l'écran se cache : il ne revient pas seul", () => {
    expect(leaveAndComeBack()).toEqual([null, "menu", null, null]);
  });
});
