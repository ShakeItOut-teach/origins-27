import { afterEach, describe, expect, it } from "vitest";
import { forgetHiddenNames, heardFrom, hideName, unnamed } from "./nameVeil";

const SPECIES = "Lycozoon abyssalis";
const VILAIN = { name: "Vilain", species: SPECIES };
const card = { slot: 12, name: "Vilain", species: SPECIES, tier: 4 };

const hear = async (path: string, body: object): Promise<unknown> =>
  heardFrom(path, Response.json(body)).json();

afterEach(forgetHiddenNames);

describe("un nom signalé ne se voit plus chez celui qui l'a signalé", () => {
  it("sans signalement, une réponse ne change pas, pas même d'objet", () => {
    const crowd = { cards: [card] };
    expect(unnamed(crowd)).toBe(crowd);
  });

  it("sur une vitrine, l'espèce revient, et rien ne dit plus qu'un nom a été choisi", () => {
    hideName(VILAIN);
    const other = { slot: 3, name: "Mirtal", species: "Lycocaris pelagica" };
    const seen = unnamed({ cards: [card, other], taken: { a: 1 } });
    expect(seen).toEqual({ cards: [{ slot: 12, name: SPECIES, tier: 4 }, other], taken: { a: 1 } });
    expect(seen.cards[1]).toBe(other);
  });

  it("dans la ligne des héros rares aussi, et les autres noms y restent", () => {
    hideName(VILAIN);
    const news = (name: string) => ({ name, hero: "heros-mosasaure", at: 5 });
    const crowd = { cards: [], heroNews: [news("Vilain"), news("Nautile 27"), news(SPECIES)] };
    expect(unnamed(crowd).heroNews).toEqual([news(SPECIES), news("Nautile 27"), news(SPECIES)]);
  });

  it("le même objet ne se revoile pas, sauf après un nouveau signalement", () => {
    hideName(VILAIN);
    const crowd = { cards: [card, { slot: 3, name: "Mirtal" }] };
    const seen = unnamed(crowd);
    expect(unnamed(crowd)).toBe(seen);
    hideName({ name: "Mirtal", species: "Lycocaris pelagica" });
    expect(unnamed(crowd).cards.map(({ name }) => name)).toEqual([SPECIES, "Lycocaris pelagica"]);
  });

  it("dans les fils, les renforts et la discussion aussi, citations comprises", async () => {
    hideName(VILAIN);
    const feeds = {
      attacks: [{ attackerName: "Vilain", defenderName: "Mirtal", helpers: ["Vilain", "Otzi"] }],
      spies: [{ spyName: "Mirtal", targetName: "Vilain" }],
    };
    expect(await hear("fils", feeds)).toEqual({
      attacks: [{ attackerName: SPECIES, defenderName: "Mirtal", helpers: [SPECIES, "Otzi"] }],
      spies: [{ spyName: "Mirtal", targetName: SPECIES }],
    });
    const chat = {
      messages: [
        { name: "Vilain", text: "Vilain temps" },
        { name: "Otzi", text: "« Vilain : bonjour » oui" },
        { name: "Otzi", text: "«\u00A0Vilain\u00A0: bonjour\u00A0» oui" },
        { name: "Otzi", text: '"Vilain: hello" yes' },
        { name: "Otzi", text: "« Vilaine : bonjour » oui" },
      ],
      hidden: [{ slot: 12, name: "Vilain" }],
    };
    expect(await hear("discussion", chat)).toEqual({
      messages: [
        { name: SPECIES, text: "Vilain temps" },
        { name: "Otzi", text: `« ${SPECIES} : bonjour » oui` },
        { name: "Otzi", text: `«\u00A0${SPECIES}\u00A0: bonjour\u00A0» oui` },
        { name: "Otzi", text: `"${SPECIES}: hello" yes` },
        { name: "Otzi", text: "« Vilaine : bonjour » oui" },
      ],
      hidden: [{ slot: 12, name: SPECIES }],
    });
  });

  it("après un rechargement, la visite apprend les noms cachés et s'applique à elle-même", async () => {
    const visit = await hear("etat", {
      state: { crowd: { cards: [card] } },
      reportedNames: [VILAIN],
    });
    expect(visit).toMatchObject({ state: { crowd: { cards: [{ slot: 12, name: SPECIES }] } } });
    expect(await hear("amis", { friends: [{ id: 4, name: "Vilain" }] })).toEqual({
      friends: [{ id: 4, name: SPECIES }],
    });
  });

  it("la base n'a pas répondu : ce qu'on savait reste ; plus rien de signalé : le nom revient", async () => {
    await hear("etat", { reportedNames: [VILAIN] });
    await hear("etat", { reportedNames: null });
    expect(unnamed({ name: "Vilain" })).toEqual({ name: SPECIES });
    await hear("etat", {});
    expect(unnamed({ name: "Vilain" })).toEqual({ name: "Vilain" });
  });

  it("un signalement tout juste parti tient, même si une visite d'avant répond après", async () => {
    hideName(VILAIN);
    await hear("etat", {});
    expect(unnamed({ name: "Vilain" })).toEqual({ name: SPECIES });
  });

  it("la partie d'un autre compte arrive sans rechargement : les noms cachés s'oublient", async () => {
    await hear("etat", { state: { seed: 1 } });
    hideName(VILAIN);
    await hear("ordre", { state: { seed: 1 } });
    await hear("etat", { reportedNames: null });
    expect(unnamed({ name: "Vilain" })).toEqual({ name: SPECIES });
    const visit = { state: { seed: 2, name: "Vilain" }, reportedNames: null };
    expect(await hear("etat", visit)).toEqual(visit);
    expect(unnamed({ name: "Vilain" })).toEqual({ name: "Vilain" });
    hideName(VILAIN);
    await hear("ordre", { state: { seed: 3 } });
    expect(unnamed({ name: "Vilain" })).toEqual({ name: "Vilain" });
  });

  it("son propre nom et les écrans du gardien disent toujours vrai", async () => {
    hideName(VILAIN);
    for (const path of ["nom", "noms", "triche"])
      expect(await hear(path, VILAIN), path).toEqual(VILAIN);
  });

  it("une liste abîmée ne casse pas la visite", async () => {
    const broken = { reportedNames: [{ name: 3 }, "Vilain", VILAIN], name: "Vilain" };
    expect(await hear("etat", broken)).toMatchObject({ name: SPECIES });
    expect(await hear("etat", { reportedNames: "Vilain", name: "Vilain" })).toMatchObject({
      name: "Vilain",
    });
  });
});
