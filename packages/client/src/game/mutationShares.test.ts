import { MUTATION_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { fetchShares, readShares, shareText } from "./mutationShares";

/** La part des espèces par mutation (QV-18), vue du client. */
const [FIRST, SECOND] = MUTATION_IDS;

describe("les parts lues", () => {
  it("chaque part en pour cent ; rien d'autre n'est gardé", () => {
    expect(readShares({ shares: { [FIRST]: 38, [SECOND]: 0, inconnue: 50 } })).toEqual({
      [FIRST]: 38,
      [SECOND]: 0,
    });
  });

  it("sous le seuil, d'un serveur d'avant ou abîmées : aucune part", () => {
    expect(readShares({ shares: {} })).toEqual({});
    expect(readShares(null)).toEqual({});
    expect(readShares({ shares: { [FIRST]: 101, [SECOND]: 1.5 } })).toEqual({});
  });

  it("demandées au chemin /mutations ; une panne n'en donne aucune", async () => {
    const asked: string[] = [];
    const ok = (path: string) => {
      asked.push(path);
      return Promise.resolve(new Response(JSON.stringify({ shares: { [FIRST]: 12 } })));
    };
    expect(await fetchShares(ok)).toEqual({ [FIRST]: 12 });
    expect(asked).toEqual(["mutations"]);
    const refused = () => Promise.resolve(new Response("", { status: 429 }));
    expect(await fetchShares(refused)).toEqual({});
    expect(await fetchShares(() => Promise.reject(new Error("réseau")))).toEqual({});
  });

  it("la phrase sous la mutation, en français et en anglais", () => {
    expect(shareText(38, "fr")).toBe("38 % des espèces l’ont choisie cette saison");
    expect(shareText(38, "en")).toBe("38% of species chose it this season");
  });
});
