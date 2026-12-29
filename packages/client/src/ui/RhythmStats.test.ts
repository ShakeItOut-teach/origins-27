import type { RhythmTable } from "@o27/data/rhythm";
import type * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import type { Lang } from "../game/text";
import { propsOf, walk } from "./heldHooks.fixture";
import { Unread } from "./NamesPanel";
import { RhythmStats } from "./RhythmStats";
import { Voice } from "./Voice";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const COUNTED: RhythmTable = {
  premier: "2027-01-03",
  dernier: "2027-01-09",
  comptes: 12,
  absents: 2,
  nouveaux: 1,
  pauses: [0, 1, 2, 2, 4],
  peu: 1,
  egaux: [5, 4, 1, 1],
  heures: [9, 2, 1, 0],
};
const FAILED = "Pas de réponse du serveur. Réessayez.";

function open(lang: Lang, ...answers: readonly (object | number | Error)[]) {
  const left = [...answers];
  const ask = vi.fn(() => {
    const next = left.shift();
    if (next instanceof Error) return Promise.reject(next);
    if (next === undefined) return new Promise<Response>(() => undefined);
    return Promise.resolve(
      typeof next === "number"
        ? new Response("{}", { status: next })
        : Response.json({ rythmes: next }),
    );
  });
  const focus = vi.fn();
  const live = mountLive(RhythmStats, { ask, lang }, (tree) => {
    const title = walk(tree).find(({ type }) => type === "h3") as
      ReactElement<{ ref: { current: unknown } }> | undefined;
    if (title !== undefined) title.props.ref.current = { focus };
  });
  const html = (): string => renderToStaticMarkup(live.tree() as ReactElement);
  const heard = (): unknown => propsOf(live.tree(), Voice)?.children;
  const failed = () => {
    const props = propsOf(live.tree(), Unread);
    if (props === null) throw new Error("panne absente");
    const unread = mountLive(Unread, props);
    const press = (): void => {
      const button = walk(unread.tree()).find(({ type }) => type === "button") as
        ReactElement<{ onClick: () => void }> | undefined;
      button?.props.onClick();
    };
    const said = (): unknown => propsOf(unread.tree(), Voice)?.children;
    return { press, said };
  };
  return { ask, html, heard, failed, focus, live };
}

const rows = (html: string): string[] =>
  [
    ...html.matchAll(/<li><span>(.*?)<\/span><strong>(.*?)<\/strong><small>(.*?)<\/small><\/li>/g),
  ].map(([, name, count, share]) =>
    `${String(name)} | ${String(count)} | ${String(share)}`.replaceAll("\u00A0", " "),
  );

describe("le bloc « Rythme des joueurs », pour un gardien (ADR 0257)", () => {
  it("attend, en le disant, tant que le serveur n'a pas répondu", () => {
    const { ask, html } = open("fr");
    expect(html()).toContain("Rythme des joueurs</h3>");
    expect(html()).toContain("<p>Lecture en cours…</p>");
    expect(html()).not.toContain("<li>");
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("l'attente puis le résumé passent par une zone née vide (ADR 0164)", async () => {
    const { html, heard } = open("fr", COUNTED);
    expect(html()).toContain('<div class="voice-only" role="status"></div>');
    expect(heard()).toBe("Lecture en cours…");
    await answersIn();
    expect(heard()).toBe("12 comptes ont joué du 3 janvier au 9 janvier.");
  });

  it("avant le premier jour compté, dit quand revenir", async () => {
    const { html } = open("fr", { attendu: "2027-01-04" });
    await answersIn();
    expect(html()).toContain("La mesure commence. Premiers chiffres à partir du 4 janvier.");
    expect(html()).not.toContain("<li>");
  });

  it("personne n'a joué : une phrase, pas un tableau de zéros", async () => {
    const { html } = open("fr", { ...COUNTED, comptes: 0 });
    await answersIn();
    expect(html()).toContain("Personne n’a joué du 3 janvier au 9 janvier.");
    expect(html()).not.toContain("<li>");
  });

  it("compte par tranche, sans aucun nom, et chaque tableau fait le compte de tous", async () => {
    const { html } = open("fr", COUNTED);
    await answersIn();
    expect(html()).toContain("12 comptes ont joué du 3 janvier au 9 janvier.");
    expect(html()).toContain("Rien ici n’accuse personne.");
    expect(html()).not.toContain("d’abord");
    expect(html()).toContain("Les heures jouées, en moyenne par jour joué");
    expect(html()).toContain("presque la même attente, entre une minute et deux heures.");
    expect(rows(html())).toEqual([
      "Moins de 2 h | 0 | 0 %",
      "De 2 h à 4 h | 1 | 8 %",
      "De 4 h à 6 h | 2 | 17 %",
      "De 6 h à 8 h | 2 | 17 %",
      "8 h et plus | 4 | 33 %",
      "Au moins un jour sans jouer | 2 | 17 %",
      "Arrivé pendant cette période | 1 | 8 %",
      "Moins de 25 % | 5 | 42 %",
      "De 25 % à 50 % | 4 | 33 %",
      "De 50 % à 75 % | 1 | 8 %",
      "75 % et plus | 1 | 8 %",
      "Trop peu de ces retours pour le dire | 1 | 8 %",
      "Moins de 6 h | 9 | 75 %",
      "De 6 h à 12 h | 2 | 17 %",
      "De 12 h à 18 h | 1 | 8 %",
      "18 h et plus | 0 | 0 %",
    ]);
  });

  it("un seul jour, un seul compte, et en anglais", async () => {
    const { html } = open("en", { ...COUNTED, dernier: COUNTED.premier, comptes: 1 });
    await answersIn();
    expect(html()).toContain("1 account played on 3 January.");
    expect(rows(html())[0]).toBe("Under 2 h | 0 | 0%");
    expect(html()).toContain("Under 2\u00A0h<");
    expect(html()).toContain("Hours played, on average per day played");
    expect(html()).toContain("almost the same wait, between one minute and two hours.");
    expect(html()).not.toContain("first");
    expect(html()).not.toMatch(/\{[a-z]\}/);
  });

  it.each([
    ["un refus", 500],
    ["pas de réseau", new Error("réseau")],
    ["une réponse abîmée", { ...COUNTED, pauses: [1] }],
  ])("en panne après %s : le dit, et « Réessayer » relit", async (_, answer) => {
    const { ask, html, failed } = open("fr", answer, COUNTED);
    await answersIn();
    expect(html()).toContain(FAILED);
    failed().press();
    expect(ask).toHaveBeenCalledTimes(2);
    await answersIn();
    expect(html()).not.toContain(FAILED);
    expect(html()).toContain("12 comptes ont joué");
  });

  it("deux pannes de suite : « Réessayer » répond encore, puis le focus va au titre", async () => {
    const { ask, html, heard, failed, focus } = open("fr", 500, 500, COUNTED);
    await answersIn();
    const { press, said } = failed();
    for (const calls of [2, 3]) {
      expect(heard()).toBeNull();
      expect(said()).toBe(FAILED);
      press();
      expect(said()).toBe(false);
      press();
      expect(ask).toHaveBeenCalledTimes(calls);
      expect(focus).not.toHaveBeenCalled();
      await answersIn();
    }
    expect(focus).toHaveBeenCalledOnce();
    expect(html()).toContain("12 comptes ont joué");
  });

  it("fermé avant la réponse : rien ne bouge", async () => {
    const { html, live } = open("fr", COUNTED);
    live.unmount();
    await answersIn();
    expect(html()).toContain("Lecture en cours…");
  });
});
