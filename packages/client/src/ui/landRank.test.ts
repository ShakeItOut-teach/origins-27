/**
 * La fiche d'un organite au plus haut rang (ADR 0115, décision 6). Un APEX y trouve le niveau 21,
 * son prix et sa durée, comme un niveau de plus ; la Vacuole dit avant l'achat que la réserve
 * double. Sous la mer, le refus dit le chemin : sortir des eaux, avec la course à l'APEX en lien.
 */
import { DAY_MS, capacity, createPlayer, levelCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { gainLines } from "../game/gainLines";
import { APEX_RACE_PLACE } from "../game/landRank";
import { fillText, formatAmount, formatShort, translate } from "../game/text";
import type { Place } from "../game/tabs";
import { SheetOffer } from "./SheetOffer";
import { TopRankNote } from "./TopRankNote";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 25 * DAY_MS;
const TOP = BALANCE.higherRanks.maxLevel;
const fr = (key: Parameters<typeof translate>[1]): string => translate("fr", key);
const words = (html: string): string => html.replace(/<[^>]*>/g, "");

function player(where: "sea" | "land", tier = BALANCE.apex.tier): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const organelles = { ...base.organelles };
  for (const id of ORGANELLE_IDS) organelles[id] = TOP;
  return {
    ...base,
    tier,
    organelles,
    resources: { sugar: 10 ** 15, bricks: 10 ** 15, proteins: 10 ** 12 },
    apex: where === "land" ? { endsAt: NOW - DAY_MS, place: 3 } : null,
  };
}

const offer = (state: PlayerState, id: OrganelleId): string =>
  renderToStaticMarkup(
    createElement(SheetOffer, {
      state,
      lang: "fr",
      id,
      level: TOP,
      planned: TOP,
      busy: false,
      capped: false,
      affordable: true,
      pinned: true,
      onGoFurther: () => undefined,
      onOpen: () => undefined,
      onAct: () => undefined,
    }),
  );

const note = (
  state: PlayerState,
  id: OrganelleId,
  onGo: (place: Place) => void = () => undefined,
) => renderToStaticMarkup(createElement(TopRankNote, { state, id, lang: "fr", onGo }));

describe("un APEX au rang 20 : le niveau 21 est proposé", () => {
  it("comme un niveau de plus, avec son prix, et sans « aller plus loin »", () => {
    const html = offer(player("land"), "ribosome");
    expect(words(html)).toContain(fillText(fr("landRank.offer"), { n: TOP + 1 }));
    expect(html).toContain('data-testid="sheet-action"');
    expect(html).not.toContain('data-testid="sheet-go-further"');
    const cost = levelCost(player("land"), "ribosome", TOP + 1);
    expect(words(html)).toContain(formatAmount(cost.bricks, "fr"));
  });

  it("la Vacuole dit, avant l'achat, que la réserve double", () => {
    const land = player("land");
    const html = offer(land, "vacuole");
    expect(words(html)).toContain(fillText(fr("landRank.storage"), { n: TOP + 1 }));
    const doubled = capacity(
      { ...land, organelles: { ...land.organelles, vacuole: TOP + 1 } },
      "sugar",
    );
    expect(words(html)).toContain(formatShort(doubled, "fr"));
    // Les autres organites n'en disent rien.
    expect(offer(land, "ribosome")).not.toContain('data-testid="land-storage"');
  });
});

describe("un seul calcul de la réserve", () => {
  it("la réserve du niveau 21 s'écrit comme dans le « ? »", () => {
    const land = player("land");
    const html = words(offer(land, "vacuole"));
    const lines = gainLines(land, "vacuole", "fr").filter((line) => line.grows);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      const after = line.value.parts.at(-1)?.text ?? "absent";
      expect(html, line.id).toContain(after);
    }
  });
});

describe("sous la mer, au rang 20, le refus dit le chemin", () => {
  it("le niveau 21 s'ouvre sur la terre ferme, et la course à l'APEX est en lien", () => {
    const html = note(player("sea"), "ribosome");
    expect(words(html)).toContain(fillText(fr("landRank.needsLand"), { n: TOP + 1 }));
    expect(html).toContain('data-testid="land-rank-go"');
    expect(html).not.toContain(fr("sheet.maxed"));
  });

  it("le lien mène à la course à l'APEX, dans Saison", () => {
    expect(fr("landRank.goApex").length).toBeGreaterThan(0);
    expect(note(player("sea"), "ribosome")).toContain(fr("landRank.goApex"));
    expect(APEX_RACE_PLACE).toEqual({ tab: "season", rubric: "apex" });
  });

  it("avant la course à l'APEX, la fiche dit seulement le plus haut niveau atteint", () => {
    const html = note(player("sea", BALANCE.apex.tier - 1), "ribosome");
    expect(words(html)).toContain(fr("sheet.maxed"));
    expect(html).not.toContain("land-rank-go");
  });

  it("au rang 21, l'APEX est au plus haut niveau", () => {
    const land = player("land");
    const top = { ...land, organelles: { ...land.organelles, ribosome: TOP + 1 } };
    expect(words(note(top, "ribosome"))).toContain(fr("sheet.maxed"));
  });
});
