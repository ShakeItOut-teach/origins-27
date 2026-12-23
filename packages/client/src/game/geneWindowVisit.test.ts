import { MICRO, createPlayer } from "@o27/core";
import type * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reopenFirstRow, useFirstRowOpen } from "./geneWindow";
import { mountLive } from "./liveHooks.fixture";
import type { Place } from "./tabs";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const T0 = 1_800_000_000_000;
const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
const state = { ...base, tier: 2, resources: { sugar: 1_000 * MICRO, bricks: 0, proteins: 0 } };
const onCell: Place = { tab: "cell", rubric: null };
const onGenes: Place = { tab: "cell", rubric: "genes" };

describe("l'annonce des gènes pendant une visite (ADR 0162)", () => {
  beforeEach(() => {
    reopenFirstRow();
  });

  it("la rubrique visitée, l'annonce ne revient pas de la visite", () => {
    const visit = mountLive((here: Place) => useFirstRowOpen(state, here, true), onCell);
    expect(visit.tree()).toBe(true);
    visit.set(onGenes);
    expect(visit.tree()).toBe(false);
    visit.set(onCell);
    expect(visit.tree()).toBe(false);
  });
});
