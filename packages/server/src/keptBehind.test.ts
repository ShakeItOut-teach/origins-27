import { describe, expect, it } from "vitest";
import { JSON_HEADERS, setup } from "./router-setup";

describe("/reprendre : la partie qui reste derrière (ADR 0238)", () => {
  it("un compte sans récolte cette saison, mais avec des planches ou un nom, est dit gardé", async () => {
    const played = { etat: { counters: { harvests: 0 } } };
    const said = async (plates: unknown, name: unknown, row: unknown = played) => {
      const t = setup();
      t.db.answer("reprendre_partie", () => false);
      t.db.table("etats_joueur", () => ({ data: row, error: null }));
      t.db.answer("lire_planches", () => plates);
      t.db.answer("lire_nom", () => name);
      return (await t.post("reprendre", { ancien: "ANCIEN" }, "COMPTE")).body;
    };
    const plates = [{ season: 1, name: "Protomonas originis" }];
    const name = { nom: "Corail", choisi_le: 1 };
    expect(await said(plates, null)).toEqual({ moved: false, kept: true });
    expect(await said([], name)).toEqual({ moved: false, kept: true });
    expect(await said([], name, null)).toEqual({ moved: false, kept: true });
    expect(await said([], null)).toEqual({ moved: false, kept: false });
    const withdrawn = { nom: null, choisi_le: null, retire: true };
    expect(await said([], withdrawn)).toEqual({ moved: false, kept: false });
  });

  it.each(["lire_planches", "lire_nom"])(
    "%s échoue sur un compte sans récolte : 500, l'appareil redemandera",
    async (name) => {
      const t = setup();
      t.db.answer("reprendre_partie", () => false);
      t.db.fail(name, { message: "lecture" });
      const reply = await t.post("reprendre", { ancien: "ANCIEN" }, "COMPTE");
      expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
      expect(t.logs).toHaveLength(1);
      expect(t.db.argsOf(name)).toEqual([{ p_joueur: "30000000-0000-4000-8000-000000000001" }]);
    },
  );
});
