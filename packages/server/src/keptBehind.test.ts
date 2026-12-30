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

  it("les avis suivent quand rien ne reste à rouvrir ; ceux d'une partie gardée ne bougent pas (ADR 0268)", async () => {
    const moved = async (
      harvests: number | null,
      over: Record<string, unknown> = {},
      to?: string,
    ) => {
      const t = setup();
      const row = harvests === null ? null : { etat: { counters: { harvests } } };
      t.db.answer("reprendre_partie", () => false);
      t.db.table("etats_joueur", () => ({ data: row, error: null }));
      for (const [name, said] of Object.entries(over)) t.db.answer(name, () => said);
      const { body } = await t.post("reprendre", { ancien: "ANCIEN" }, to);
      return { body, carried: t.db.argsOf("porter_avis") };
    };
    const carried = [
      {
        p_de: "30000000-0000-4000-8000-000000000001",
        p_vers: "40000000-0000-4000-8000-000000000001",
      },
    ];
    const left = { moved: false, kept: false };
    const kept = { body: { moved: false, kept: true }, carried: [] };
    expect(await moved(0, {}, "COMPTE")).toEqual({ body: left, carried });
    expect(await moved(null, {}, "COMPTE")).toEqual({ body: left, carried });
    expect(await moved(3, {}, "COMPTE")).toEqual(kept);
    expect(await moved(0, { lire_planches: [{ season: 1 }] }, "COMPTE")).toEqual(kept);
    expect(await moved(0, { lire_nom: { nom: "Corail" } }, "COMPTE")).toEqual(kept);
    expect(await moved(0)).toEqual({ body: left, carried: [] });
  });

  it("les avis n'ont pas pu suivre : 500, l'appareil redemandera", async () => {
    const t = setup();
    t.db.answer("reprendre_partie", () => false);
    t.db.table("etats_joueur", () => ({ data: null, error: null }));
    t.db.fail("porter_avis", { message: "écriture" });
    const reply = await t.post("reprendre", { ancien: "ANCIEN" }, "COMPTE");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toHaveLength(1);
  });
});
