import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { RING_ORDER, SLOT_POSITION } from "./slots";

/** Le médaillon (48 px), l'étiquette du niveau qui pend dessous, et le Noyau (60 px). */
const MEDALLION = 24;
const CORE = 30;
/** L'étiquette du niveau : 22 px de large au moins, du bas du médaillon moins 9 px, 18 px de haut. */
const LABEL = { half: 13, top: MEDALLION - 9, bottom: MEDALLION - 9 + 18 };
/** Ce qu'il reste au moins entre deux médaillons, pour que deux doigts ne se trompent pas. */
const GAP = 4;
/**
 * Les largeurs de la planche (89 % de l'écran) : un téléphone de 360 px de large, un de 375 px,
 * et la plus grande planche, sur un écran large.
 */
const WIDTHS = [320, 334, 520];

function pixels(id: OrganelleId, width: number): { x: number; y: number } {
  const at = SLOT_POSITION[id];
  return { x: (parseFloat(at.left) / 100) * width, y: (parseFloat(at.top) / 100) * width };
}

/** Le point du rectangle le plus proche d'un centre : un cercle et un rectangle se touchent-ils ? */
function touches(
  box: { x0: number; y0: number; x1: number; y1: number },
  c: { x: number; y: number },
): boolean {
  const nx = Math.max(box.x0, Math.min(c.x, box.x1));
  const ny = Math.max(box.y0, Math.min(c.y, box.y1));
  return Math.hypot(nx - c.x, ny - c.y) < MEDALLION + GAP / 2;
}

describe("la cellule à quatorze bâtiments (ADR 0104)", () => {
  it("chaque bâtiment a sa place : le Noyau au centre, les treize autres autour", () => {
    expect([...RING_ORDER].sort()).toEqual(ORGANELLE_IDS.filter((id) => id !== "nucleus").sort());
    expect(SLOT_POSITION.nucleus).toEqual({ left: "50%", top: "50%" });
    const places = ORGANELLE_IDS.map((id) => `${SLOT_POSITION[id].left} ${SLOT_POSITION[id].top}`);
    expect(new Set(places).size).toBe(ORGANELLE_IDS.length);
  });

  it.each(WIDTHS)("sur une planche de %i px, aucun médaillon n'en chevauche un autre", (width) => {
    for (const a of RING_ORDER) {
      const pa = pixels(a, width);
      // Tout le médaillon est sur la planche, et loin du Noyau.
      expect(Math.hypot(pa.x - width / 2, pa.y - width / 2) + MEDALLION, a).toBeLessThanOrEqual(
        width / 2,
      );
      expect(Math.hypot(pa.x - width / 2, pa.y - width / 2), a).toBeGreaterThan(
        CORE + MEDALLION + GAP,
      );
      for (const b of RING_ORDER) {
        if (a === b) continue;
        const pb = pixels(b, width);
        expect(Math.hypot(pa.x - pb.x, pa.y - pb.y), `${a} / ${b}`).toBeGreaterThanOrEqual(
          2 * MEDALLION + GAP,
        );
        // L'étiquette du niveau de l'un ne couvre jamais le médaillon de l'autre.
        const label = {
          x0: pa.x - LABEL.half,
          x1: pa.x + LABEL.half,
          y0: pa.y + LABEL.top,
          y1: pa.y + LABEL.bottom,
        };
        expect(touches(label, pb), `étiquette de ${a} sur ${b}`).toBe(false);
      }
    }
  });

  it("l'échelle « 10 µm » se pose au bas de la planche, dans la place laissée libre", () => {
    for (const width of WIDTHS) {
      // La barre : 40 px de large, au milieu, posée à 3,5 % du bas, 19 px de haut.
      const bar = {
        x0: width / 2 - 20,
        x1: width / 2 + 20,
        y0: width * 0.965 - 19,
        y1: width * 0.965,
      };
      for (const id of RING_ORDER) expect(touches(bar, pixels(id, width)), id).toBe(false);
    }
  });
});
