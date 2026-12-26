import { FRIEND_CODE_SIGNS } from "@o27/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { friendUrl } from "./friendLink";
import { DOT, MARGIN, QR_FACE, drawQr, qrGrid, qrHole } from "./qr";
import type { QrGrid } from "./qr";
import { readQr } from "./qrReader.fixture";

const signs = Array.from(FRIEND_CODE_SIGNS);
const codes = signs.map((_, index) =>
  Array.from({ length: 6 }, (__, step) => signs[(index * (step + 3) + step) % signs.length]).join(
    "",
  ),
);

describe("le QR code du lien, écrit à la main et relu par un autre lecteur (C-07)", () => {
  it.each(codes)("%s : le lecteur relit exactement le lien, sans une erreur", (code) => {
    const read = readQr(qrGrid(friendUrl(code)));
    expect(read.text).toBe(`https://origins27.com/?ami=${code}`);
    expect(read.level).toBe("H");
    expect(read.repaired.every((count) => count === 0)).toBe(true);
  });

  it.each(codes)("%s : le portrait posé au milieu laisse le lien lisible", (code) => {
    const grid = qrGrid(friendUrl(code));
    const hidden = grid.map((row, r) => row.map((dark, c) => dark && !qrHole(grid, r, c)));
    const read = readQr(hidden);
    expect(read.text).toBe(friendUrl(code));
    for (const count of read.repaired) expect(count).toBeLessThanOrEqual(read.limit - 2);
  });

  it("le masque se choisit pour chaque lien, le plus facile à lire", () => {
    const masks = codes.map((code) => readQr(qrGrid(friendUrl(code))).mask);
    expect(new Set(masks).size).toBeGreaterThan(2);
  });

  it("un carré blanc de neuf cases au milieu, et rien des repères", () => {
    const grid = qrGrid(friendUrl("K7PM2Q"));
    const holes = grid.flatMap((row, r) => row.filter((_, c) => qrHole(grid, r, c)));
    expect(holes).toHaveLength(QR_FACE * QR_FACE);
  });

  it.each([1, 7, 14, 15, 24, 34, 44, 58])("un texte de %d signes se relit aussi", (length) => {
    const text = "https://origins27.com/?ami=K7PM2Q&suite-du-texte-jusqu-au-bout".slice(0, length);
    expect(readQr(qrGrid(text)).text).toBe(text);
  });

  it("un texte trop long est refusé, jamais coupé", () => {
    expect(() => qrGrid("x".repeat(59))).toThrow(/trop long/);
  });

  it("le lecteur refuse un code abîmé : il ne devine pas", () => {
    const grid: QrGrid = qrGrid(friendUrl("K7PM2Q")).map((row, r) =>
      row.map((dark, c) => (r > 9 && c > 9 && c < 30 ? r % 2 === 0 : dark)),
    );
    expect(() => readQr(grid)).toThrow();
  });
});

describe("la toile du QR code", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("la toile garde quatre points de marge, peint chaque point sombre à sa place et laisse le trou du portrait", () => {
    vi.stubGlobal("getComputedStyle", () => ({ color: "encre" }));
    const painted = new Set<string>();
    const pen = {
      fillStyle: "",
      clearRect: () => {
        painted.clear();
      },
      fillRect: (x: number, y: number, width: number, height: number) => {
        expect([width, height, pen.fillStyle]).toEqual([16, 16, "encre"]);
        painted.add(`${String(x)},${String(y)}`);
      },
    };
    const grid = qrGrid(friendUrl("K7PM2Q"));
    drawQr({ getContext: () => pen } as unknown as HTMLCanvasElement, grid);
    const expected = grid.flatMap((row, r) =>
      row.flatMap((dark, c) =>
        dark && !qrHole(grid, r, c) ? [`${String((c + 4) * 16)},${String((r + 4) * 16)}`] : [],
      ),
    );
    expect([...painted].sort()).toEqual(expected.sort());
    expect([MARGIN, DOT]).toEqual([4, 16]);
    const mirrored = expected.map((spot) => spot.split(",").reverse().join(","));
    expect(mirrored.sort()).not.toEqual(expected);
  });

  it("sans contexte 2D, rien n'est peint", () => {
    const canvas = { getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => {
      drawQr(canvas, qrGrid(friendUrl("K7PM2Q")));
    }).not.toThrow();
  });
});
