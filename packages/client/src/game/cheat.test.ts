// L'onglet « Triche » vu du client (R-142c2) : la réponse du serveur est relue par le schéma de
// `data`, qui écarte un champ inconnu ; rien de tordu n'est montré ; le compte des signalements
// fait le point rouge.
import { describe, expect, it } from "vitest";
import { askCheat, cheatCount, cheatOutcome, cheatViewOf, cheatWaiting, readCheat } from "./cheat";
import { reportKind } from "./cheat-judge";
import { cheatDate, cheatFacts, cheatName, cheatRole, cheatText } from "./cheat-text";
import { guardScreenText } from "./guardText";

const account = (nom: string | null, role: "profite" | "pille" | null, pillages = 0) => ({
  nom,
  palier: 2,
  zone: 1,
  place: 14,
  monde: 1,
  visiteur: nom === null,
  role,
  pillages,
});

const VIEW = {
  signalements: [
    {
      id: 7,
      sorte: "meme_ip_pillages",
      creeLe: Date.UTC(2026, 11, 3, 9, 30),
      comptes: [account("Ala", "profite", 4), account(null, "pille", 4)],
    },
    { id: 3, sorte: "meme_ip", creeLe: 0, comptes: [account("Bo", null), account("Cy", null)] },
  ],
  marquesDuJour: 2,
};

type Reply = [number, unknown] | Error;

/** Un faux chemin : il note ce qu'il reçoit et répond ce qu'on lui dit. */
function fakeCall(reply: Reply) {
  const calls: { path: string; body: unknown }[] = [];
  const call = (path: string, body: unknown): Promise<Response> => {
    calls.push({ path, body });
    if (reply instanceof Error) return Promise.reject(reply);
    return Promise.resolve(new Response(JSON.stringify(reply[1]), { status: reply[0] }));
  };
  return { call, calls };
}

describe("la vue de la triche relue", () => {
  it("une vue en règle est gardée telle quelle", () => {
    expect(readCheat(VIEW)).toEqual(VIEW);
  });

  it("un champ inconnu, venu d'un serveur plus récent, est écarté sans cacher l'onglet", () => {
    const view = readCheat({ ...VIEW, nouveau: "a@b.c" });
    expect(view).toEqual(VIEW);
    expect(JSON.stringify(view)).not.toContain("a@b.c");
  });

  it("une vue tordue n'est pas montrée", () => {
    expect(readCheat("tordu")).toBeNull();
    expect(readCheat({ signalements: [] })).toBeNull();
    const unknownKind = { ...VIEW, signalements: [{ ...VIEW.signalements[1], sorte: "" }] };
    expect(readCheat(unknownKind)).toBeNull();
  });

  it("un signalement d'une sorte inconnue garde l'onglet, sous un nom général (C-16)", () => {
    const view = readCheat({
      ...VIEW,
      signalements: [...VIEW.signalements, { ...VIEW.signalements[0], id: 9, sorte: "ami" }],
    });
    expect(view?.signalements.map((one) => guardScreenText("fr", reportKind(one)))).toEqual([
      "Même adresse IP et pillages",
      "Même adresse IP",
      "Autre signalement",
    ]);
    expect(reportKind({ sorte: "constructor" })).toBe("cheat.otherReport");
  });

  it("le point rouge compte les signalements à regarder", () => {
    const view = readCheat(VIEW);
    expect(view === null ? -1 : cheatCount(view)).toBe(2);
    expect(cheatCount({ signalements: [], marquesDuJour: 0 })).toBe(0);
  });

  it("la date d'un signalement se lit dans la langue du joueur", () => {
    // Midi UTC : le même jour sur tous les fuseaux de la Terre.
    const at = Date.UTC(2026, 11, 3, 12, 0);
    expect(cheatDate(at, "fr")).toContain("3 déc");
    expect(cheatDate(at, "en")).toContain("3 Dec");
  });
});

describe("ce que l'onglet dit d'un compte", () => {
  it("son nom, ou « Sans nom »", () => {
    expect(cheatName(account("Ala", null), "fr")).toBe("Ala");
    expect(cheatName(account(null, null), "fr")).toBe("Sans nom");
    expect(cheatName(account(null, null), "en")).toBe("No name");
  });

  it("palier, zone, place, monde, puis visiteur ou e-mail, jamais l'e-mail", () => {
    expect(cheatFacts(account("Ala", null), "fr")).toBe(
      "palier 2 · Zone de minuit · place 14 · monde 1 · lié à un courriel",
    );
    expect(cheatFacts(account(null, null), "en")).toContain("visitor");
  });

  it("un fait que le serveur n'a pas est sauté", () => {
    const bare = { ...account("Ala", null), palier: null, zone: null, place: null, monde: null };
    expect(cheatFacts(bare, "fr")).toBe("lié à un courriel");
  });

  it("dans un pillage : qui profite, qui est pillé, et combien de fois ; rien sinon", () => {
    expect(cheatRole(account("Ala", "profite", 4), "fr")).toBe("profite · 4 pillages");
    expect(cheatRole(account(null, "pille", 3), "fr")).toBe("pillé · 3 pillages");
    expect(cheatRole(account(null, "pille", 3), "en")).toBe("raided · 3 raids");
    expect(cheatRole(account("Bo", null), "fr")).toBeNull();
  });

  it("un texte à trou est rempli, jamais laissé tel quel", () => {
    expect(cheatText("cheat.marks", 2, "fr")).toBe("Vos visites marquées aujourd’hui : 2");
    expect(cheatText("cheat.entry", 12, "en")).toBe("Cheating, 12 to look at");
  });
});

describe("le point rouge de l'entrée", () => {
  it("compte les signalements et le dit dans le nom du bouton", () => {
    expect(cheatWaiting(readCheat(VIEW), "fr")).toEqual({
      count: 2,
      name: "Triche, 2 à regarder",
    });
  });

  it("rien tant que la vue n'est pas là, ni quand il ne reste rien", () => {
    expect(cheatWaiting(null, "fr")).toBeUndefined();
    expect(cheatWaiting({ signalements: [], marquesDuJour: 0 }, "fr")).toBeUndefined();
  });
});

describe("le chemin triche", () => {
  it("lire : un corps vide vers le chemin triche", async () => {
    const { call, calls } = fakeCall([200, VIEW]);
    expect(await askCheat(call, {})).toEqual(VIEW);
    expect(calls).toEqual([{ path: "triche", body: {} }]);
  });

  it("écarter : l'identifiant du signalement, puis la liste à jour", async () => {
    const after = { signalements: [VIEW.signalements[1]], marquesDuJour: 2 };
    const { call, calls } = fakeCall([200, after]);
    expect(await askCheat(call, { ecarter: 7 })).toEqual(after);
    expect(calls).toEqual([{ path: "triche", body: { ecarter: 7 } }]);
  });

  it("un compte qui n'est pas gardien, une panne ou une réponse tordue : rien", async () => {
    expect(await askCheat(fakeCall([403, { error: "gardien" }]).call, {})).toBeNull();
    expect(await askCheat(fakeCall([500, { error: "server" }]).call, {})).toBeNull();
    expect(await askCheat(fakeCall([429, {}]).call, {})).toBeNull();
    expect(await askCheat(fakeCall([200, "tordu"]).call, {})).toBeNull();
    expect(await askCheat(fakeCall(new Error("réseau")).call, {})).toBeNull();
  });

  it("« Triche » : le choix compte par compte, puis la liste à jour (R-142d2)", async () => {
    const after = { signalements: [VIEW.signalements[1]], marquesDuJour: 2 };
    const juger = { id: 7, comptes: [{ numero: 1, verdict: "tricheur" as const }] };
    const { call, calls } = fakeCall([200, after]);
    expect(await askCheat(call, { juger })).toEqual(after);
    expect(calls).toEqual([{ path: "triche", body: { juger } }]);
  });

  it("« Triche » refusé (400) se dit ; un 400 sur un autre bouton reste une panne", async () => {
    const juger = { id: 7, comptes: [{ numero: 1, verdict: "tricheur" as const }] };
    expect(await askCheat(fakeCall([400, { status: "invalid" }]).call, { juger })).toBe("refused");
    expect(await askCheat(fakeCall([400, { error: "body" }]).call, { ecarter: 7 })).toBeNull();
  });
});

describe("ce que l'écran fait d'une réponse", () => {
  it("fait, refusé, ou pas de réponse ; la vue seulement quand il y en a une", () => {
    const shown = readCheat(VIEW);
    expect(shown).toEqual(VIEW);
    expect(cheatOutcome(shown)).toBe("done");
    expect(cheatOutcome("refused")).toBe("refused");
    expect(cheatOutcome(null)).toBe("failed");
    expect(cheatViewOf(shown)).toBe(shown);
    expect(cheatViewOf("refused")).toBeNull();
    expect(cheatViewOf(null)).toBeNull();
  });
});
