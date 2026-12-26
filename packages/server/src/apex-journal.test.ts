// Chaque APEX est inscrit au journal du serveur, la Gazette (plan BP-04) : le serveur range la
// sortie des eaux dans la vitrine du joueur, et la donne aux autres humains de son monde.
import { DAY_MS, apexLineage, deserializeState, gazette, withCrowd } from "@o27/core";
import type { Crowd, PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { INFO, setup } from "./router-setup";

const BOB = {
  slot: 41,
  name: "Bobus maximus",
  hue: 200,
  tier: 12,
  zone: 3,
  scores: { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0, duel: 0 },
  week: 0,
  contest: 0,
  seenAt: 0,
  family: "predation",
};

describe("le journal des APEX passe par le serveur (BP-04)", () => {
  it("la vitrine d'un joueur sorti des eaux porte sa lignée, son instant et sa place", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    const saved = t.states.get("10000000-0000-4000-8000-000000000001");
    if (saved === undefined) throw new Error("partie attendue");
    const state = deserializeState(JSON.stringify(saved.etat));
    const landed: PlayerState = { ...state, apex: { endsAt: state.now - DAY_MS, place: 7 } };
    t.states.set("10000000-0000-4000-8000-000000000001", {
      ...saved,
      etat: JSON.parse(JSON.stringify(landed)) as unknown,
    });
    await t.post("etat", { info: INFO });
    await t.settle();
    const shown = t.db.argsOf("montrer_vitrine").at(-1);
    expect(shown).toMatchObject({
      p_carte: { apex: { lineage: apexLineage(landed), at: landed.apex?.endsAt, place: 7 } },
    });
  });

  it("l'APEX d'un autre humain arrive dans la foule, et la Gazette l'inscrit", async () => {
    const t = setup();
    const apex = { lineage: "triceratops", at: t.time.now - 3_600_000, place: 2 };
    t.db.answer("lire_foule_du_monde", () => ({ cards: [{ ...BOB, seenAt: t.time.now, apex }] }));
    const reply = await t.post("etat", { info: INFO });
    const body = reply.body as { state: { crowd: Crowd } };
    expect(body.state.crowd.cards[0]?.apex).toEqual(apex);
    const saved = t.states.get("10000000-0000-4000-8000-000000000001");
    if (saved === undefined) throw new Error("partie attendue");
    const state = deserializeState(JSON.stringify(saved.etat));
    const paper = gazette(withCrowd(state, body.state.crowd));
    expect(paper.apexes).toMatchObject([{ name: BOB.name, lineage: "triceratops", place: 2 }]);
  });
});
