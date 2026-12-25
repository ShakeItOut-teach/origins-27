import { expect, it } from "vitest";
import { placeSpoken, settledSpoken } from "./slideSpoken";

it("la nouvelle place se dit avec le nom de l'organite, dans les deux langues (F-11)", () => {
  const place = { x: 0.123, y: 0.02 };
  expect(settledSpoken("fr", "vacuole", place)).toBe(
    "Vacuole\u00A0: 12\u00A0% depuis la gauche, 2\u00A0% depuis le haut",
  );
  expect(settledSpoken("en", "vacuole", place)).toContain(placeSpoken("en", place));
  expect(settledSpoken("en", "vacuole", place)).toMatch(/^Vacuole: 12%/);
});
