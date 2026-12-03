// Le podium de la saison relu côté écran (R-139, tâche A5) : ce que le serveur envoie est relu
// champ par champ, les APEX sont rangés sans hasard, et rien d'inconnu n'est montré.
import { describe, expect, it } from "vitest";
import { readPodiumReply, readSpecies } from "./podium";

const result = (name: string, power: number, lineage = "pterosaur", cell = 10) => ({
  name,
  slot: 3,
  banner: "aby",
  landed: true,
  landedDay: 21,
  lineage,
  families: [
    { family: "mobility", genes: 6 },
    { family: "unknown", genes: 9 },
  ],
  mutations: ["swiftCilia", "notAMutation"],
  zone: 4,
  nucleus: 3,
  scores: { power, cell, troops: 0, loot: 0, defense: 0, duel: 0 },
  kills: 2,
});

describe("la réponse du podium", () => {
  it("tant que le podium se compte : ni podium, ni ligne du joueur", () => {
    expect(readPodiumReply({ status: "done", podium: null, player: null })).toEqual({
      podium: null,
      mine: null,
    });
    expect(readPodiumReply({ status: "closed" })).toBeNull();
    expect(readPodiumReply("tordu")).toBeNull();
  });

  it("la ligne du joueur : ses rangs, nuls tant qu'ils se comptent", () => {
    const reply = readPodiumReply({
      status: "done",
      podium: null,
      player: { monde: 2, rangMonde: 4, rangSaison: null, resultat: result("Ala", 50) },
    });
    expect(reply?.mine).toMatchObject({ world: 2, worldRank: 4, seasonRank: null });
    expect(reply?.mine?.species.name).toBe("Ala");
  });

  it("le podium : joueurs, bannières, premiers, APEX par puissance, lignées par nombre", () => {
    const reply = readPodiumReply({
      status: "done",
      podium: {
        joueurs: [{ monde: 1, resultat: result("Un", 900) }],
        lignes: [
          {
            sorte: "banner",
            entree: { banner: "krk", world: 2, humans: 4, power: 99, lineage: "tyrannosaur" },
          },
          { sorte: "banner", entree: { banner: "zzz", world: 1 } },
          { sorte: "apex:pterosaur", entree: { world: 2, result: result("Petit", 100) } },
          {
            sorte: "apex:tyrannosaur",
            entree: { world: 1, result: result("Grand", 800, "tyrannosaur") },
          },
          { sorte: "apex:nobody", entree: { world: 1, result: result("Faux", 999) } },
          { sorte: "first:cell", entree: { world: 3, result: result("Cell", 10) } },
        ],
        lignees: [
          { lignee: "pterosaur", nombre: 2 },
          { lignee: "tyrannosaur", nombre: 7 },
          { lignee: "nobody", nombre: 50 },
        ],
      },
      player: null,
    });
    const podium = reply?.podium;
    expect(podium?.players.map((player) => player.species.name)).toEqual(["Un"]);
    expect(podium?.banners).toEqual([
      { banner: "krk", world: 2, humans: 4, lineage: "tyrannosaur" },
    ]);
    expect(podium?.apex.map((line) => line.lineage)).toEqual(["tyrannosaur", "pterosaur"]);
    expect(podium?.firsts).toMatchObject([{ ranking: "cell", world: 3 }]);
    expect(podium?.lineages).toEqual([
      { lineage: "tyrannosaur", count: 7 },
      { lineage: "pterosaur", count: 2 },
    ]);
  });

  it("des APEX de même puissance : la cellule, puis le monde, puis l'ordre des lignées", () => {
    const reply = readPodiumReply({
      status: "done",
      podium: {
        lignes: [
          { sorte: "apex:earlyBird", entree: { world: 1, result: result("C", 5, "earlyBird") } },
          { sorte: "apex:pterosaur", entree: { world: 2, result: result("B", 5) } },
          { sorte: "apex:tyrannosaur", entree: { world: 2, result: result("A", 5, "x", 20) } },
          { sorte: "apex:stegosaur", entree: { world: 1, result: result("D", 5, "stegosaur") } },
        ],
      },
    });
    expect(reply?.podium?.apex.map((line) => line.species.name)).toEqual(["A", "D", "C", "B"]);
  });
});

describe("une espèce figée", () => {
  it("écarte familles, mutations, lignée et bannière inconnues", () => {
    expect(readSpecies({ ...result("X", 1, "dragon"), banner: "pirate" })).toMatchObject({
      lineage: null,
      banner: null,
      families: [{ family: "mobility", genes: 6 }],
      mutations: ["swiftCilia"],
      power: 1,
      landedDay: 21,
    });
  });

  it("sans nom, ce n'est pas une espèce ; restée dans l'eau, pas de jour de sortie", () => {
    expect(readSpecies({ name: "" })).toBeNull();
    expect(readSpecies(null)).toBeNull();
    expect(readSpecies({ ...result("Y", 1), landed: false })?.landedDay).toBeNull();
  });
});
