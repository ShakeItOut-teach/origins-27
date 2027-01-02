import { DAY_MS, MICRO, capacity, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { gainLines } from "../game/gainLines";
import { APEX_RACE_PLACE } from "../game/landRank";
import { levelView } from "../game/levelButton";
import { fillText, formatDuration, formatShort, setScience, translate } from "../game/text";
import { readSheet } from "../game/tokenSheet.fixture";
import { FurtherNote } from "./FurtherNote";
import { LevelNotes } from "./LevelNotes";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 25 * DAY_MS;
const TOP = BALANCE.higherRanks.maxLevel;

afterEach(() => {
  setScience(true);
});

function player(
  organelles: Partial<PlayerState["organelles"]>,
  more: Partial<PlayerState> = {},
): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const rich = 10 ** 9 * MICRO;
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 9, vacuole: 9, ...organelles },
    resources: { sugar: rich, bricks: rich, proteins: rich },
    ...more,
  };
}

const everyTop = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, TOP]));
const apex = (tier: number, land: boolean): PlayerState =>
  player(everyTop, { tier, apex: land ? { endsAt: NOW - DAY_MS, place: 3 } : null });

const notes = (state: PlayerState, id: OrganelleId): string =>
  renderToStaticMarkup(
    createElement(LevelNotes, {
      ...{ state, id, lang: "fr", view: levelView(state, id) },
      onAct: () => undefined,
    }),
  );
const words = (html: string): string => html.replace(/<[^>]*>/g, "");

const site = (organelle: OrganelleId, toLevel: number) => ({
  construction: { organelle, toLevel, endsAt: NOW + 90_000, durationMs: 90_000, helped: false },
});
const full = {
  buildQueue: Array.from({ length: BALANCE.buildQueue.size }, () => ({
    organelle: "cilia" as const,
    toLevel: 1,
    paid: { sugar: 0, bricks: 0, proteins: 0 },
  })),
};

describe("ce que le bouton de niveau ne peut pas dire, juste dessous", () => {
  it("rien à expliquer : rien", () => {
    expect(notes(player({ cilia: 3 }), "cilia")).toBe("");
  });

  it("le Noyau nomme chaque organite trop bas, avec le niveau qu'il lui faut, en lien", () => {
    setScience(false);
    const state = player({ nucleus: 3, mitochondrion: 3, cilia: 1, ribosome: 2 }, { tier: 4 });
    const html = notes(state, "nucleus");
    expect(words(html)).toContain("Il vous manque\u00A0: Cils 3, Fabrique 3");
    expect(html).toContain('data-testid="need-cilia"');
    expect(html).toContain('data-testid="need-ribosome"');
    const ready = player({ nucleus: 3, mitochondrion: 3, cilia: 3, ribosome: 3 }, { tier: 4 });
    expect(notes(ready, "nucleus")).toBe("");
  });

  it("la file pleine se dit, et le Centrosome la dit aussi", () => {
    const state = player({ vacuole: 4, nursery: 4 }, { ...site("wall", 1), ...full });
    for (const id of ["vacuole", "nursery"] as const)
      expect(notes(state, id)).toContain('data-testid="sheet-queue-full"');
  });

  it("au palier 0, un chantier ailleurs éteint le bouton et le dit", () => {
    const resources = { sugar: 139 * MICRO, bricks: 0, proteins: 0 };
    const young = { ...createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 }), resources };
    const state = { ...young, ...site("mitochondrion", 1) };
    expect(levelView(state, "ribosome").step).toMatchObject({ kind: "offer", blocked: true });
    const d = formatDuration(90_000, "fr");
    expect(words(notes(state, "ribosome"))).toContain(`Chantier en cours, encore ${d}`);
    expect(notes(state, "ribosome")).not.toContain("sheet-queue-full");
    expect(notes(young, "ribosome")).not.toContain("Chantier en cours");
    const open = player({ vacuole: 4 }, site("wall", 1));
    expect(notes(open, "vacuole")).not.toContain("Chantier en cours");
  });

  it("pendant son chantier, le niveau d'après se met en file juste sous la jauge", () => {
    const html = notes(player({ cilia: 3 }, site("cilia", 4)), "cilia");
    expect(html).toMatch(/<button[^>]*data-testid="sheet-action"/);
    expect(words(html)).toContain("Mettre en file");
  });

  it("Entrée met en file le niveau d'après, dans une fiche", () => {
    const state = player({ cilia: 3 }, site("cilia", 4));
    const shown = (enter: boolean) =>
      renderToStaticMarkup(
        createElement(LevelNotes, {
          ...{ state, id: "cilia", lang: "fr", view: levelView(state, "cilia"), enter },
          onAct: () => undefined,
        }),
      );
    expect(shown(true)).toMatch(/data-testid="sheet-action" data-enter=""/);
    expect(notes(state, "cilia")).not.toContain("data-enter");
    const file = readSheet("../ui/OrganelleSheet.tsx");
    expect(file).toContain("enter: !shape.full");
    expect(readSheet("../ui/BuildingHead.tsx")).not.toContain("enter");
  });

  it("une ressource que rien ne donne : la raison, avec son icône", () => {
    const state = player(
      { cilia: 3, ribosome: 0 },
      { resources: { sugar: 10 ** 9 * MICRO, bricks: 0, proteins: 0 } },
    );
    expect(notes(state, "cilia")).toMatch(
      /data-testid="missing-why-bricks"[^>]*><svg[^>]*>[^]*?<\/svg>[^<]{10,}</,
    );
  });

  it("un prix plus grand que la réserve : le chemin de la Vacuole ; jamais vers elle-même", () => {
    const state = player({ nucleus: 19, cilia: 18, vacuole: 1 });
    expect(notes(state, "cilia")).toContain('class="storage-hint"');
    for (let vacuole = 0; vacuole < TOP; vacuole++)
      expect(notes(player({ nucleus: TOP, vacuole }), "vacuole"), String(vacuole)).toBe("");
  });
});

describe("au plus haut rang", () => {
  it("sous la mer : le niveau suivant s'ouvre sur la terre ferme, et la course est dans Saison", () => {
    const text = words(notes(apex(BALANCE.apex.tier, false), "ribosome"));
    expect(text).toContain(fillText(translate("fr", "landRank.needsLand"), { n: TOP + 1 }));
    expect(APEX_RACE_PLACE).toEqual({ tab: "season", rubric: "apex" });
  });

  it("un APEX : le niveau 21, et la Vacuole dit avant l'achat que la réserve double", () => {
    const land = apex(BALANCE.apex.tier, true);
    const html = words(notes(land, "vacuole"));
    expect(html).toContain(fillText(translate("fr", "landRank.offer"), { n: TOP + 1 }));
    const after = { ...land, organelles: { ...land.organelles, vacuole: TOP + 1 } };
    expect(html).toContain(formatShort(capacity(after, "sugar"), "fr"));
    const lines = gainLines(land, "vacuole", "fr").filter((line) => line.grows);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines)
      expect(html, line.id).toContain(line.value.parts.at(-1)?.text ?? "absent");
    expect(notes(land, "ribosome")).not.toContain('data-testid="land-storage"');
  });
});

describe("« Aller plus loin », derrière le « ? »", () => {
  const further = (state: PlayerState, id: OrganelleId): string =>
    renderToStaticMarkup(createElement(FurtherNote, { state, id, lang: "fr" }));
  const high = BALANCE.organelles.mitochondrion.maxLevel;

  it("se lit au-delà du chemin ordinaire, jamais avant ni sur la terre ferme", () => {
    const state = player({ nucleus: high + 1, mitochondrion: high });
    expect(further(state, "mitochondrion")).toContain('data-testid="sheet-go-further"');
    expect(further(player({ mitochondrion: 3 }), "mitochondrion")).toBe("");
    expect(further(apex(BALANCE.apex.tier, true), "ribosome")).toBe("");
  });

  it("n'est plus écrit sous le bouton", () => {
    const state = player({ nucleus: high + 1, mitochondrion: high });
    expect(notes(state, "mitochondrion")).not.toContain("sheet-higher");
  });
});
