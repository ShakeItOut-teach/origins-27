import { huntForce, partyOf } from "@o27/core";
import { describe, expect, it } from "vitest";
import { huntVerdict } from "./huntVerdict";

const party = partyOf({ hunter: 4 });
const alone = huntForce(party, "soft", false);

describe("l'issue d'une chasse annoncée sur la fiche", () => {
  it("annonce une victoire quand le groupe est plus fort", () => {
    expect(alone).toBeGreaterThan(1);
    expect(huntVerdict("fr", party, "soft", alone - 1, false)).toBe(
      `victoire (${String(alone)} contre ${String(alone - 1)})`,
    );
    expect(huntVerdict("en", party, "soft", alone - 1, false)).toBe(
      `victory (${String(alone)} against ${String(alone - 1)})`,
    );
  });

  it("annonce une défaite à égalité", () => {
    expect(huntVerdict("fr", party, "soft", alone, false)).toBe(
      `défaite (${String(alone)} contre ${String(alone)})`,
    );
  });

  it("le même groupe perd sans toucher et gagne en touchant", () => {
    const struck = huntForce(party, "soft", true);
    expect(huntVerdict("fr", party, "soft", alone, false)).toMatch(/^défaite/);
    expect(huntVerdict("fr", party, "soft", alone, true)).toBe(
      `victoire (${String(struck)} contre ${String(alone)})`,
    );
  });
});
