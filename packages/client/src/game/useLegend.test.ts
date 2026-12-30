import type { Gesture } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { startBackKey } from "./backKey";
import { phone } from "./backKey.fixture";
import { mountLive } from "./liveHooks.fixture";
import { legendHandlers, useLegend } from "./useLegend";
import type { LegendWays } from "./useLegend";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

/** Une légende d'essai : ce qu'elle a fait, compté. */
function harness(open: boolean, gesture?: Gesture) {
  const done = { set: [] as boolean[], focused: 0, noted: [] as Gesture[] };
  const ways: LegendWays = {
    open,
    setOpen: (next) => done.set.push(next),
    focusButton: () => (done.focused += 1),
    note: (one) => done.noted.push(one),
    gesture,
  };
  return { handlers: legendHandlers(ways), done };
}

/** Une touche d'essai, qui compte ce qu'on lui demande. */
function key(name: string) {
  const asked = { stopped: 0, prevented: 0 };
  return {
    asked,
    event: {
      key: name,
      stopPropagation: () => (asked.stopped += 1),
      preventDefault: () => (asked.prevented += 1),
    },
  };
}

/** Un geste de la table, pour l'essai. */
const GESTURE: Gesture = "legendCapsule";

describe("la légende du « ? » (ADR 0146, G-60)", () => {
  it("Échap la ferme, s'arrête là (la fenêtre autour reste ouverte) et rend le focus au « ? »", () => {
    const { handlers, done } = harness(true);
    const { event, asked } = key("Escape");
    handlers.onKeyDown(event);
    expect(asked).toEqual({ stopped: 1, prevented: 1 });
    expect(done.set).toEqual([false]);
    expect(done.focused).toBe(1);
  });

  it("une autre touche ne fait rien", () => {
    const { handlers, done } = harness(true);
    const { event, asked } = key("Enter");
    handlers.onKeyDown(event);
    expect(asked).toEqual({ stopped: 0, prevented: 0 });
    expect(done.set).toEqual([]);
    expect(done.focused).toBe(0);
  });

  it("l'ouverture compte son geste, une fois (C-17)", () => {
    const { handlers, done } = harness(false, GESTURE);
    handlers.toggle();
    expect(done.set).toEqual([true]);
    expect(done.noted).toEqual([GESTURE]);
  });

  it("la fermeture, et une légende sans geste, ne comptent rien", () => {
    const closing = harness(true, GESTURE);
    closing.handlers.toggle();
    expect(closing.done.set).toEqual([false]);
    expect(closing.done.noted).toEqual([]);
    const bare = harness(false);
    bare.handlers.toggle();
    expect(bare.done.noted).toEqual([]);
  });

  it("le crochet : fermée au départ, un identifiant pour relier le « ? » à sa légende", () => {
    const seen: { open: boolean | null; id: string } = { open: null, id: "" };
    const Probe = () => {
      const legend = useLegend(GESTURE);
      seen.open = legend.open;
      seen.id = legend.id;
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    expect(seen.open).toBe(false);
    expect(seen.id).not.toBe("");
  });

  it("le retour du téléphone ferme le « ? » (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const sheet = mountLive(() => useLegend(GESTURE), {});
    const legend = () => sheet.tree() as ReturnType<typeof useLegend>;
    legend().toggle();
    expect(legend().open).toBe(true);
    device.back();
    expect(legend().open).toBe(false);
  });

  it("changer de fiche referme le « ? »", () => {
    const sheet = mountLive(
      (props: { readonly subject: string }) => useLegend(GESTURE, props.subject),
      { subject: "nucleus" },
    );
    const legend = () => sheet.tree() as ReturnType<typeof useLegend>;
    legend().toggle();
    sheet.set({ subject: "nucleus" });
    expect(legend().open).toBe(true);
    sheet.set({ subject: "nursery" });
    expect(legend().open).toBe(false);
    sheet.set({ subject: "nucleus" });
    expect(legend().open).toBe(false);
    legend().toggle();
    expect(legend().open).toBe(true);
  });
});
