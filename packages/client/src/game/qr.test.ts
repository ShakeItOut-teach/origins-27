import { FRIEND_CODE_SIGNS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { friendUrl } from "./friendLink";
import { QR_FACE, qrGrid, qrHole } from "./qr";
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
