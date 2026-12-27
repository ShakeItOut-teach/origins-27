import { createPlayer } from "@o27/core";
import type { NameRequest } from "@o27/data";
import { NAME_ANSWERS } from "@o27/data/profile-name";
import { describe, expect, it, vi } from "vitest";
import {
  createNameBook,
  isUnfinished,
  mayRename,
  nameLength,
  nextChange,
  refusalText,
  sharedNameBook,
  typedProblem,
} from "./naming";
import type { NameRefusal } from "./naming";

const NEXT = 1_800_000_000_000;
const CHOSEN = NEXT - 7 * 86_400_000;
type Reply = object | number | "lost";

function party(renamed = vi.fn()) {
  let state = createPlayer(7, NEXT, NEXT, { worldSeed: 27, slot: 4 });
  return {
    renamed,
    store: { renamed, getState: () => state },
    at: (now: number, seed = 7): void => {
      state = { ...state, now, seed };
    },
  };
}

function server(...replies: Reply[]) {
  const asks: NameRequest[] = [];
  const ask = (request: NameRequest): Promise<Response> => {
    asks.push(request);
    const reply = replies.shift() ?? "lost";
    if (reply === "lost") return Promise.reject(new Error("coupure"));
    if (typeof reply === "number")
      return Promise.resolve(new Response(JSON.stringify({}), { status: reply }));
    return Promise.resolve(Response.json({ status: "done", name: null, nextAt: null, ...reply }));
  };
  const { store, ...game } = party();
  return { asks, ...game, store, ask, book: createNameBook(ask, store) };
}

function slow() {
  const waiting = new Map<string, (response: Response) => void>();
  const losing = new Map<string, (error: Error) => void>();
  const { store, ...game } = party();
  const asks: NameRequest[] = [];
  const ask = (request: NameRequest): Promise<Response> =>
    new Promise((done, lose) => {
      asks.push(request);
      const to = "choisir" in request ? "choisir" : "lire";
      waiting.set(to, done);
      losing.set(to, lose);
    });
  const answer = (to: "choisir" | "lire", reply: object): void => {
    waiting.get(to)?.(Response.json({ status: "done", name: null, nextAt: null, ...reply }));
  };
  const lose = (to: "choisir" | "lire"): void => {
    losing.get(to)?.(new Error("coupure"));
  };
  return { asks, ...game, answer, lose, book: createNameBook(ask, store) };
}

describe("le nom, demandé au serveur", () => {
  it("lire dit quand un changement est possible, et pose le nom du serveur", async () => {
    const { book, renamed, asks } = server({ name: "Mirtal", nextAt: NEXT });
    expect(book.read()).toEqual({ status: "waiting" });
    await book.look();
    expect(asks).toEqual([{}]);
    expect(book.read()).toEqual({ status: "known", nextAt: NEXT });
    expect(renamed).toHaveBeenCalledWith("Mirtal", CHOSEN);
  });

  it("l'envoi en cours, puis son refus, se lisent dans le carnet jusqu'à ce qu'on les oublie", async () => {
    const { book, answer } = slow();
    expect(book.sent()).toBeNull();
    const choice = book.choose(" Mirtal ");
    book.forget();
    expect(book.sent()).toEqual({ name: "Mirtal", refusal: null });
    answer("choisir", { chosen: "taken" });
    expect(await choice).toBe("taken");
    expect(book.sent()).toEqual({ name: "Mirtal", refusal: "taken" });
    const told = vi.fn();
    book.subscribe(told);
    book.forget();
    expect([book.sent(), told.mock.calls.length]).toEqual([null, 1]);
    const again = book.choose("Mirtal");
    answer("choisir", { name: "Mirtal", nextAt: NEXT, chosen: "done" });
    await again;
    expect(book.sent()).toBeNull();
  });

  it("rouvrir le Profil avant 30 s ne redemande rien", async () => {
    const { book, asks, at } = server({}, 500, {}, {}, {});
    at(NEXT);
    await book.visit();
    at(NEXT + 29_999);
    await book.visit();
    expect(asks).toHaveLength(1);
    at(NEXT + 30_000);
    await book.visit();
    expect(asks).toHaveLength(2);
    at(NEXT + 31_000);
    await book.visit();
    expect(asks).toHaveLength(2);
    at(NEXT);
    await book.visit();
    expect(asks).toHaveLength(3);
  });

  it("avec la partie d'un autre compte, rouvrir le Profil relit tout de suite", async () => {
    const { book, asks, at } = server({}, {});
    at(NEXT);
    await book.visit();
    at(NEXT + 1, 8);
    await book.visit();
    expect(asks).toHaveLength(2);
  });

  it("après une lecture en panne, rouvrir le Profil redemande tout de suite", async () => {
    const { book, asks, at } = server(500, {});
    at(NEXT);
    await book.visit();
    at(NEXT + 1);
    await book.visit();
    expect(asks).toHaveLength(2);
    expect(book.read()).toEqual({ status: "known", nextAt: null });
  });

  it("une autre partie oublie la vue de l'ancienne, même si sa lecture échoue", async () => {
    const { book, asks, at } = server({ nextAt: NEXT + 5 }, "lost", {});
    await book.visit();
    expect(book.read()).toEqual({ status: "known", nextAt: NEXT + 5 });
    at(NEXT + 1, 8);
    const visit = book.visit();
    expect(book.read()).toEqual({ status: "waiting" });
    await visit;
    expect(book.read()).toEqual({ status: "failed" });
    at(NEXT + 2, 8);
    await book.visit();
    expect(asks).toHaveLength(3);
    expect(book.read()).toEqual({ status: "known", nextAt: null });
  });

  it("une lecture de l'ancienne partie, arrivée après le changement, est ignorée", async () => {
    const { book, renamed, answer, at } = slow();
    const visit = book.visit();
    at(NEXT, 8);
    answer("lire", { name: "Mirtal", nextAt: NEXT + 5 });
    await visit;
    expect(renamed).not.toHaveBeenCalled();
    expect(book.read()).toEqual({ status: "waiting" });
  });

  it.each(["réussie", "refusée", "perdue"])(
    "une réponse %s, arrivée après un changement de partie, ne touche ni le nom ni le carnet",
    async (way) => {
      const { book, renamed, asks, answer, lose, at } = slow();
      const choice = book.choose("Mirtal");
      at(NEXT, 8);
      if (way === "perdue") lose("choisir");
      else
        answer("choisir", {
          ...(way === "réussie" ? { name: "Mirtal", chosen: "done" } : { chosen: "taken" }),
          nextAt: NEXT + 5,
        });
      await vi.waitFor(() => {
        expect(book.sent()).toBeNull();
      });
      expect(asks).toEqual([{ choisir: "Mirtal" }]);
      expect(renamed).not.toHaveBeenCalled();
      expect(await choice).toBeUndefined();
      expect(book.read()).toEqual({ status: "waiting" });
    },
  );

  it("une relecture de l'ancienne partie, après un envoi perdu, est ignorée aussi", async () => {
    const { book, renamed, asks, answer, lose, at } = slow();
    const choice = book.choose("Mirtal");
    lose("choisir");
    await vi.waitFor(() => {
      expect(asks).toHaveLength(2);
    });
    at(NEXT, 8);
    answer("lire", { name: "Mirtal", nextAt: NEXT + 5 });
    const refusal = await choice;
    expect([book.sent(), renamed.mock.calls, refusal]).toEqual([null, [], undefined]);
  });

  it("l'envoi et le refus d'une partie ne se lisent pas sur une autre", async () => {
    const { book, answer, at } = slow();
    const choice = book.choose("Mirtal");
    answer("choisir", { chosen: "sanctioned" });
    await choice;
    expect(book.sent()).toEqual({ name: "Mirtal", refusal: "sanctioned" });
    at(NEXT, 8);
    const visit = book.visit();
    expect(book.sent()).toBeNull();
    answer("lire", {});
    await visit;
    expect(book.sent()).toBeNull();
  });

  it("un nom tapé sous une partie ne part pas pour une autre", async () => {
    const { book, asks, at } = server();
    at(NEXT, 8);
    expect(await book.choose("Mirtal")).toBeUndefined();
    expect([asks, book.sent()]).toEqual([[], null]);
  });

  it("sans délai en cours, le nom lu n'a pas de date de choix", async () => {
    const { book, renamed } = server({ name: "Mirtal" });
    await book.look();
    expect(renamed).toHaveBeenCalledWith("Mirtal", null);
  });

  it.each<[string, Reply]>([
    ["une coupure", "lost"],
    ["une panne", 500],
    ["trop de demandes", 429],
    ["une réponse illisible", { nextAt: "demain" }],
  ])("%s à la lecture se voit, et une seconde lecture la répare", async (_, reply) => {
    const { book, renamed } = server(reply, {});
    await book.look();
    expect(book.read()).toEqual({ status: "failed" });
    expect(renamed).not.toHaveBeenCalled();
    await book.look();
    expect(book.read()).toEqual({ status: "known", nextAt: null });
  });

  it("une panne après une lecture réussie garde ce qu'on savait", async () => {
    const { book } = server({ nextAt: NEXT }, "lost");
    await book.look();
    await book.look();
    expect(book.read()).toEqual({ status: "known", nextAt: NEXT });
  });

  it("choisi : le nom rangé part, et tout le jeu le sait", async () => {
    const { book, renamed, asks } = server({ chosen: "done", name: "Mir tal", nextAt: NEXT });
    expect(await book.choose("  Mir   tal ")).toBeNull();
    expect(asks).toEqual([{ choisir: "Mir tal" }]);
    expect(renamed).toHaveBeenCalledWith("Mir tal", CHOSEN);
    expect(book.read()).toEqual({ status: "known", nextAt: NEXT });
  });

  it("chaque refus du serveur revient tel quel ; `locked` et un mot inconnu passent pour une panne", async () => {
    for (const chosen of NAME_ANSWERS.filter((answer) => answer !== "done"))
      expect(await server({ chosen }).book.choose("Mirtal"), chosen).toBe(
        chosen === "locked" ? "failed" : chosen,
      );
    expect(await server({ chosen: "tomorrow" }).book.choose("Mirtal")).toBe("failed");
  });

  it("trop de demandes le dit, sans rien redemander", async () => {
    const { book, asks } = server(429);
    expect(await book.choose("Mirtal")).toBe("tooMany");
    expect(asks).toHaveLength(1);
  });

  it.each<[string, Reply]>([
    ["perdue", "lost"],
    ["en panne", 500],
  ])("réponse %s après un changement réussi : on relit, et le nom est choisi", async (_, reply) => {
    const { book, asks, renamed } = server(reply, { name: "Mirtal", nextAt: NEXT });
    expect(await book.choose("Mirtal")).toBeNull();
    expect(asks).toEqual([{ choisir: "Mirtal" }, {}]);
    expect(renamed).toHaveBeenCalledWith("Mirtal", CHOSEN);
  });

  it("réponse perdue sans changement : le nom n'est pas confirmé", async () => {
    expect(await server("lost", { name: "Nova", nextAt: NEXT }).book.choose("Mirtal")).toBe(
      "failed",
    );
    expect(await server("lost", "lost").book.choose("Mirtal")).toBe("failed");
  });

  it("deux réponses perdues, puis « trop tôt » pour ce nom déjà à soi : c'est réussi", async () => {
    const { book } = server("lost", "lost", { name: "Mirtal", nextAt: NEXT, chosen: "tooSoon" });
    expect(await book.choose("Mirtal")).toBe("failed");
    expect(await book.choose("Mirtal")).toBeNull();
  });

  it("une lecture partie avant le choix, arrivée après, ne ramène pas l'ancien nom", async () => {
    const { book, renamed, answer } = slow();
    const late = book.look();
    const choice = book.choose("Mirtal");
    answer("choisir", { name: "Mirtal", nextAt: NEXT, chosen: "done" });
    await choice;
    answer("lire", {});
    await late;
    expect(renamed.mock.calls).toEqual([["Mirtal", CHOSEN]]);
    expect(book.read()).toEqual({ status: "known", nextAt: NEXT });
  });

  it("une lecture partie pendant le choix, arrivée après lui, ne ramène pas l'ancien nom", async () => {
    const { book, renamed, answer } = slow();
    const choice = book.choose("Mirtal");
    const late = book.look();
    answer("choisir", { name: "Mirtal", nextAt: NEXT, chosen: "done" });
    await choice;
    answer("lire", {});
    await late;
    expect(renamed.mock.calls).toEqual([["Mirtal", CHOSEN]]);
    expect(book.read()).toEqual({ status: "known", nextAt: NEXT });
  });

  it("un seul carnet par serveur : rouvrir le Profil garde ce qu'on savait", () => {
    const { ask, store } = server();
    expect(sharedNameBook(ask, store)).toBe(sharedNameBook(ask, { ...store }));
  });
});

describe("ce que l'écran dit pendant la frappe", () => {
  it.each([
    ["", null],
    ["   ", null],
    ["Mi", "short"],
    ["Mirtal", null],
    ["Mirtal des Abysses", "long"],
    ["Mirtal!", "characters"],
    ["1234", "letters"],
    ["Gardien", null],
    ["Photomonas", null],
  ])("« %s » : %s", (typed, problem) => {
    expect(typedProblem(typed)).toBe(problem);
  });

  it("compte comme le serveur : ni les espaces en trop, ni les accents en double", () => {
    expect(nameLength("  Mir   tal ")).toBe(7);
    expect(nameLength("e\u0301te")).toBe(3);
  });

  it("trop court et sans lettres ne sont pas des fautes tant qu'on tape", () => {
    expect((["short", "letters"] as const).map(isUnfinished)).toEqual([true, true]);
    expect((["long", "characters", "taken"] as const).map(isUnfinished)).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe("le prochain changement", () => {
  it("le crayon n'existe que quand un changement est possible", () => {
    const at = (nextAt: number | null) => mayRename({ status: "known", nextAt }, NEXT);
    expect([at(null), at(NEXT), at(NEXT + 1)]).toEqual([true, true, false]);
    expect(mayRename({ status: "waiting" }, NEXT)).toBe(false);
    expect(mayRename({ status: "failed" }, NEXT)).toBe(false);
  });

  it("dit ce qui reste, et rien quand c'est passé", () => {
    expect(nextChange({ status: "known", nextAt: NEXT }, NEXT - 5)).toBe(5);
    expect(nextChange({ status: "known", nextAt: NEXT }, NEXT)).toBeNull();
    expect(nextChange({ status: "failed" }, NEXT)).toBeNull();
  });

  it("jamais plus que la semaine, même si l'horloge du jeu a du retard", () => {
    const left = nextChange({ status: "known", nextAt: NEXT }, NEXT - 7 * 86_400_000 - 900);
    expect(left).toBe(7 * 86_400_000);
    expect(refusalText("fr", "tooSoon", left ?? 0)).toBe("Prochain changement dans 7 j.");
  });

  it("chaque refus a sa phrase, dans les deux langues, sans trou", () => {
    const refusals: readonly NameRefusal[] = [
      ...NAME_ANSWERS.filter((answer) => answer !== "done" && answer !== "locked"),
      "failed",
      "tooMany",
    ];
    for (const lang of ["fr", "en"] as const) {
      const said = refusals.map((one) => refusalText(lang, one, 3 * 86_400_000));
      expect(new Set(said).size).toBe(refusals.length);
      for (const text of said) expect(text).not.toMatch(/[{}]/);
    }
    expect(refusalText("fr", "short", 0)).toBe("Il faut au moins 3 caractères.");
    expect(refusalText("fr", "long", 0)).toBe("16 caractères au plus.");
    expect(refusalText("fr", "tooSoon", 3 * 86_400_000)).toBe("Prochain changement dans 3 j.");
  });
});
