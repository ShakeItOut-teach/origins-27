import { applyOrder, spliceNext } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { roleOf } from "./army";
import { AS_OFFERED } from "./centrosomeView";
import { cellsBlocked } from "./sortieText";
import { watchCues, watchOf } from "./soundCues";
import {
  openingSplice,
  reachesFar,
  readyFor,
  spliceCount,
  spliceInto,
  spliceLimit,
  spliceLines,
  spliceMax,
  spliceOrder,
  spliceQueue,
  spliceRefusalKind,
  spliceView,
} from "./splice";
import { escorting, ordered, splicer, transform } from "./splice.fixture";
import { LAST_SPLICE_KEY, readLastSplice, saveLastSplice } from "./spliceMemory";
import { undoOrder } from "./undo";

const NEAR = { troop: "hunter", into: "toxic" } as const;

describe("ce que le Spliceosome propose", () => {
  it("les seules cellules filles qui ont un niveau de plus ouvert, rangées comme au Centrosome", () => {
    const state = splicer({ hunter: 40, toxic: 7, rotifer: 90 });
    const shown = spliceLines(state).flatMap((line) => line.levels.map(({ troop }) => troop));
    expect(shown.length).toBeGreaterThan(3);
    for (const troop of TROOP_IDS)
      expect(shown.includes(troop), troop).toBe(spliceNext(state, troop) !== null);
    expect(shown).not.toContain("rotifer");
    for (const line of spliceLines(state))
      for (const { troop } of line.levels) expect(roleOf(troop), troop).toBe(line.role);
  });

  it("ne compte que les cellules libres, et montre à part les enfermées", () => {
    const state = ordered(splicer({ hunter: 40 }), [transform("hunter", "toxic", 25)]);
    const [line] = spliceLines(state);
    expect(line).toMatchObject({ role: "frappe", owned: 15, figure: "toxic" });
    expect(line?.levels[0]).toMatchObject({ troop: "hunter", owned: 15, locked: 25 });
  });

  it("toucher une famille choisit son plus vieux niveau qui a des cellules libres", () => {
    const lead = (hunter: number, toxic: number) =>
      spliceLines(splicer({ hunter, toxic }))[0]?.lead;
    expect([lead(4, 4), lead(0, 4), lead(0, 0)]).toEqual(["hunter", "toxic", "hunter"]);
  });

  it("s'ouvre sur la dernière transformée si elle est libre, sinon sur la première libre", () => {
    const state = splicer({ hunter: 0, swift: 3, toxic: 2 });
    expect(openingSplice(state, "swift")).toBe("swift");
    expect(openingSplice(state, "hunter")).toBe("toxic");
    expect(openingSplice(state, null)).toBe("toxic");
    expect(openingSplice(splicer({}), null)).toBe("hunter");
    expect(openingSplice(splicer({}, { troopRank: 1 }), null)).toBeNull();
  });

  it("« Lvl max » vise le plus haut niveau recherché ; sans deuxième pas, il n'existe pas", () => {
    const state = splicer({}, { troopRank: 5 });
    expect(spliceInto(state, "hunter", false)).toBe("toxic");
    expect(spliceInto(state, "hunter", true)).toBe("eurypterid");
    expect(reachesFar(state)).toBe(true);
    expect(reachesFar(splicer({}, { troopRank: 2 }))).toBe(false);
  });

  it("le lien du Centrosome ne se montre que si transformer est possible", () => {
    expect(readyFor(splicer({ hunter: 1 }), "hunter")).toBe(true);
    expect(readyFor(splicer({ hunter: 0 }), "hunter")).toBe(false);
    expect(readyFor(splicer({ rotifer: 5 }), "rotifer")).toBe(false);
    const unbuilt = splicer({ hunter: 1 });
    const organelles = { ...unbuilt.organelles, spliceosome: 0 };
    expect(readyFor({ ...unbuilt, organelles }, "hunter")).toBe(false);
  });
});

describe("combien en transformer", () => {
  it("propose toutes les libres, et n'en laisse jamais taper plus", () => {
    const state = splicer({ hunter: 40 });
    expect(spliceCount(state, NEAR, AS_OFFERED)).toBe(40);
    expect(spliceCount(state, NEAR, { count: 9999, by: "typed" })).toBe(40);
    expect(spliceCount(state, NEAR, { count: 0, by: "typed" })).toBe(1);
  });

  it("garde une part des réserves ; au clavier, on peut tout dépenser", () => {
    const state = splicer({ hunter: 90_000 });
    expect(spliceMax(state, NEAR)).toBeLessThan(spliceLimit(state, NEAR));
    const all = spliceCount(state, NEAR, { count: 90_000, by: "typed" });
    expect(applyOrder(state, spliceOrder(NEAR, all), state.now).ok).toBe(true);
    expect(applyOrder(state, spliceOrder(NEAR, all + 1), state.now).ok).toBe(false);
  });

  it("une seule payable se propose, même au-delà de la part gardée", () => {
    const { cost } = spliceView(splicer(), NEAR, 1, "fr");
    const state = splicer({ hunter: 3 }, { resources: { ...cost } });
    expect(spliceMax(state, NEAR)).toBe(1);
  });

  it("le prix est celui du lot, et la faim n'est dite que s'il y a de quoi transformer", () => {
    const state = splicer({ hunter: 40 });
    const [one, ten] = [1, 10].map((count) => spliceView(state, NEAR, count, "fr"));
    expect(ten?.cost.sugar).toBe((one?.cost.sugar ?? 0) * 10);
    expect(ten?.hunger?.text).toMatch(/^\+\d/);
    expect(spliceView(splicer({}), NEAR, 1, "fr").hunger).toBeNull();
  });
});

describe("le refus dit pourquoi", () => {
  const why = (state: ReturnType<typeof splicer>) => spliceRefusalKind(state, NEAR, 1);

  it("rien ne manque : aucun refus", () => {
    expect(why(splicer())).toBeNull();
  });

  it("le prix, puis aucune, puis toutes enfermées, puis toutes en route", () => {
    expect(why(splicer({ hunter: 1 }, { resources: { sugar: 0, bricks: 0, proteins: 0 } }))).toBe(
      "price",
    );
    expect(why(splicer({}))).toBe("none");
    expect(why(ordered(splicer({ hunter: 5 }), [transform("hunter", "toxic", 5)]))).toBe("locked");
    expect(why(splicer({}, escorting(5)))).toBe("away");
  });

  it("une partie enfermée, le reste en route", () => {
    const state = ordered(splicer({ hunter: 2 }), [transform("hunter", "toxic", 2)]);
    expect(why({ ...state, ...escorting(300) })).toBe("both");
  });

  it("la file pleine", () => {
    const orders = Array.from({ length: BALANCE.splicing.queueSize + 1 }, () =>
      transform("hunter", "toxic", 1),
    );
    expect(why(ordered(splicer(), orders))).toBe("busy");
  });
});

describe("la file des transformations", () => {
  it("chaque lot dit d'où il part, où il va et combien il en reste", () => {
    const state = ordered(splicer({ hunter: 40, armored: 9 }), [
      transform("hunter", "toxic", 25),
      transform("armored", "tardigrade", 9),
    ]);
    expect(spliceQueue(state, "fr", "UTC")).toMatchObject([
      { from: "hunter", troop: "toxic", count: 25, running: true },
      { from: "armored", troop: "tardigrade", count: 9, running: false },
    ]);
  });

  it("« Annuler » vaut pour le dernier lot, même longtemps après, et rend les cellules", () => {
    const state = ordered(splicer({ hunter: 40 }), [
      transform("hunter", "toxic", 10),
      transform("hunter", "rotifer", 20),
    ]);
    const later = { ...state, now: state.now + 1 };
    const order = undoOrder(later, "splicing");
    expect(order).toEqual({ type: "undoStart", target: "splicing" });
    const back = ordered(later, order === null ? [] : [order]);
    expect(back.troops.hunter).toBe(30);
    expect(spliceQueue(back, "fr")).toHaveLength(1);
    expect(undoOrder(splicer(), "splicing")).toBeNull();
  });
});

describe("la mémoire de la dernière transformée", () => {
  it("se relit, et ne croit pas n'importe quoi", () => {
    const kept = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    };
    expect(readLastSplice(shelf)).toBeNull();
    saveLastSplice(shelf, "swift");
    expect(readLastSplice(shelf)).toBe("swift");
    kept.set(LAST_SPLICE_KEY, JSON.stringify("licorne"));
    expect(readLastSplice(shelf)).toBeNull();
  });
});

describe("quand toutes sont enfermées, une sortie le dit", () => {
  it("nomme le bâtiment et le temps de la première, jamais « en route »", () => {
    const state = ordered(splicer({ hunter: 5 }), [transform("hunter", "toxic", 5)]);
    const said = cellsBlocked(state, "fr");
    expect(said).toMatch(/se transforment au Spliceosome\u00A0: la première est prête dans \d/);
    expect(cellsBlocked(splicer({ hunter: 5 }), "fr")).toBeNull();
    expect(cellsBlocked(splicer({}), "fr")).not.toContain("Spliceosome");
  });

  it("le son d'un lot s'entend comme celui d'une naissance", () => {
    const before = splicer({ hunter: 5 });
    const after = ordered(before, [transform("hunter", "toxic", 5)]);
    expect(watchCues(watchOf(before), watchOf(after))).toContain("recruit");
    expect(watchCues(watchOf(after), watchOf(before))).not.toContain("recruit");
  });
});
