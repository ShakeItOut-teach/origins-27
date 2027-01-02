import type { HumanCard, PlayerState } from "@o27/core";
import { oceanRivals, withCrowd } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { rivalTarget } from "../game/cutTargets";
import { humanCard } from "../game/human.fixture";
import { paintOcean } from "../game/oceanPaint";
import type { Ink, OceanScene } from "../game/oceanPaint";
import { HOME_PX, RING_GAP, RING_PX } from "../game/mapLabels";
import { declared } from "../game/sheetRules";
import { targetFacts } from "../game/spotFacts";
import { readSheet } from "../game/tokenSheet.fixture";
import { MapHome } from "./MapHome";
import { MapSpot } from "./MapSpot";
import { Shelter } from "./Shelter";
import { TargetHead } from "./TargetHead";
import { state as plain } from "./mapView.fixture";

const STROKE = 1.5;
const noop = (): void => undefined;
const state: PlayerState = { ...plain, shieldUntil: 0, nextRaidAt: plain.now + 1e9 };
const bubbles = (html: string): number => html.split('data-testid="shelter"').length - 1;
const [first] = oceanRivals(state);
if (first === undefined) throw new Error("un rival attendu");

const spotOf = (card: Partial<HumanCard>): string => {
  const seen = withCrowd(state, {
    cards: [
      {
        ...humanCard(Number(first.id.slice(2))),
        zone: first.zone,
        x: first.x,
        y: first.y,
        ...card,
      },
    ],
  });
  const rival = oceanRivals(seen).find(({ id }) => id === first.id);
  if (rival === undefined) throw new Error("le rival attendu");
  const target = rivalTarget(seen, rival);
  const facts = targetFacts(target, undefined, "fr");
  return (
    renderToStaticMarkup(
      createElement(MapSpot, {
        ...{ x: 0, y: 0, id: rival.id, testId: "spot", side: target.side, art: target.art },
        ...{ name: facts.name, voice: facts.voice, label: null, level: null, resting: null },
        ...{ timed: false, trip: null, isProtected: target.isProtected, onOpen: noop },
      }),
    ) + renderToStaticMarkup(createElement(TargetHead, { target, lang: "fr" }))
  );
};

describe("la bulle dessinée (ADR 0282)", () => {
  it("entoure la cellule sur la carte et sur sa fiche, et se dit", () => {
    const shown = spotOf({ shield: state.now + 1 });
    expect(bubbles(shown)).toBe(2);
    expect(shown.match(/Protégée/g)).toHaveLength(2);
    const bare = spotOf({ shield: state.now });
    expect(bubbles(bare)).toBe(0);
    expect(bare).not.toContain("Protégée");
  });

  it("entoure sa propre cellule tant qu'on est protégé", () => {
    const home = (shieldUntil: number): string =>
      renderToStaticMarkup(
        createElement(MapHome, {
          ...{ state: { ...state, shieldUntil }, lang: "fr", x: 0, y: 0, size: "icon" },
          ...{ label: "Revenir", testId: "home", onOpen: noop },
        }),
      );
    expect(bubbles(home(state.now + 1))).toBe(1);
    expect(home(state.now + 1)).toContain('aria-label="Revenir, Protégée"');
    expect(bubbles(home(state.now))).toBe(0);
  });

  it("la bulle du joueur ne mord pas sur l'anneau d'un voisin (ADR 0169)", () => {
    const reach = declared(readSheet("../ui/Shelter.css"), ".map-home .shelter", "--reach");
    const drawn = renderToStaticMarkup(createElement(Shelter, { isOn: true }));
    const radius = Number(/shelter-edge" cx="50" cy="50" r="([\d.]+)"/.exec(drawn)?.[1]);
    const edge = HOME_PX * (1 + (2 * parseFloat(reach ?? "")) / 100) * (radius / 100);
    const nearest = (HOME_PX + RING_PX + RING_GAP) / 2;
    expect(edge - STROKE / 2).toBeGreaterThan(HOME_PX / 2);
    expect(edge + STROKE / 2).toBeLessThanOrEqual(nearest - RING_PX / 2);
  });

  it("de loin, un point protégé reçoit un cercle blanc, et lui seul", () => {
    const INK = "#fff";
    const rings = (protectedDots: readonly boolean[]): number => {
      let arcs = 0;
      let drawn = 0;
      const kept: Record<string, unknown> = {};
      const ctx = new Proxy(kept, {
        get: (_, name: string) => {
          if (name in kept) return kept[name];
          if (name === "measureText") return () => ({ width: 1 });
          if (name === "beginPath") return () => (arcs = 0);
          if (name === "arc") return () => (arcs += 1);
          if (name === "stroke") return () => (drawn += kept.strokeStyle === INK ? arcs : 0);
          return noop;
        },
      }) as unknown as CanvasRenderingContext2D;
      const scene: OceanScene = {
        ...{ zones: [], faint: [], waters: [], names: [], waterNames: [], solid: [], line: [] },
        ...{ tools: { tools: 0, zoom: 0, dock: 0 }, column: String, row: String },
        dots: protectedDots.map((isProtected, x) => ({ side: "pvp", x, y: 0, isProtected })),
      };
      const ink: Ink = {
        ...{ night: "", waters: [], line: "", soft: "", text: "", pill: "", caps: "", number: "" },
        ...{ sides: { pve: "", pvp: "", ally: "" }, film: INK },
      };
      const shot = {
        solid: [],
        camera: { x: 0, y: 0, span: 40 },
        frame: { width: 375, height: 500 },
      };
      paintOcean({ water: ctx, edges: ctx }, shot, scene, ink);
      return drawn;
    };
    expect(rings([true, false, true])).toBe(2);
    expect(rings([false, false])).toBe(0);
  });
});
