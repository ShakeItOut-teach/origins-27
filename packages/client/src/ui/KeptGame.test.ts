import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Kept } from "../game/keptDesk";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame, Reopening } from "../game/keptGames";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { Dialog } from "./Dialog";
import { propsOf, walk } from "./heldHooks.fixture";
import { KeptGameEntries, KeptGameEntry } from "./KeptGameEntries";
import { KeptGameGate, KeptGameNews } from "./KeptGameGate";
import { KeptGameSheet } from "./KeptGameSheet";
import { KeptGameSheet as OnDemandSheet } from "./OnDemandViews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const GAME: KeptGame = {
  session: { access: "a", refresh: "r" },
  since: Date.parse("2026-12-27T12:00:00Z"),
  told: false,
};

function deskOf(games: readonly KeptGame[], outcomes: readonly Reopening[] = []) {
  const told: string[] = [];
  const answers = [...outcomes];
  const desk: KeptDesk = {
    onOpened: () => told.push("opened"),
    games: {
      list: () => games,
      subscribe: () => () => undefined,
      keep: () => true,
      seen: () => told.push("seen"),
      drop: () => told.push("drop"),
      reopen: () => {
        told.push("reopen");
        return Promise.resolve(answers.shift() ?? "failed");
      },
    },
  };
  return { desk, told };
}

type Pressable = ReactElement<{
  readonly "data-testid"?: string;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}>;

function sheet(outcomes: readonly Reopening[] = [], lang: "fr" | "en" = "fr") {
  const { desk, told } = deskOf([GAME], outcomes);
  const onClose = (): void => {
    told.push("close");
  };
  const live = mountLive(KeptGameSheet, { desk, game: GAME, lang, onClose });
  const dialog = () => {
    const props = propsOf(live.tree(), Dialog);
    if (typeof props?.children !== "function") throw new Error("fiche absente");
    return { ...props, body: props.children("titre", "texte") };
  };
  const button = (id: string): Pressable | undefined =>
    walk(dialog().body).find(
      (node) => (node.props as { "data-testid"?: string })["data-testid"] === id,
    ) as Pressable | undefined;
  const html = () => renderToStaticMarkup(createElement("div", null, dialog().body));
  return { told, dialog, button, html };
}

describe("la fenêtre de la partie gardée (ADR 0238)", () => {
  it("dit ce qui s'est passé, que rien n'est effacé, et où la retrouver", () => {
    const fr = sheet().html();
    expect(fr).toContain("Votre partie d’avant est gardée");
    expect(fr).toContain("n’est pas effacée");
    expect(fr).toContain("onglet Réglages");
    expect(sheet([], "en").html()).toContain("is not erased");
  });

  it("« Continuer » vient d'abord et ferme, sans rien rouvrir", () => {
    const one = sheet();
    expect(one.html().indexOf("kept-game-continue")).toBeLessThan(
      one.html().indexOf("kept-game-back"),
    );
    one.button("kept-game-continue")?.props.onClick();
    one.dialog().close?.onClose();
    expect(one.told).toEqual(["close", "close"]);
  });

  it("rouvrir : les boutons attendent, une panne se dit et se retente, puis la partie s'ouvre", async () => {
    const one = sheet(["failed", "opened"]);
    one.button("kept-game-back")?.props.onClick();
    expect(one.button("kept-game-back")?.props.disabled).toBe(true);
    expect(one.button("kept-game-continue")?.props.disabled).toBe(true);
    expect(one.html()).toContain("Ouverture…");
    await answersIn();
    expect(one.html()).toContain('role="alert"');
    expect(one.button("kept-game-back")?.props.disabled).toBe(false);
    one.button("kept-game-back")?.props.onClick();
    await answersIn();
    expect(one.told).toEqual(["reopen", "reopen", "opened"]);
  });

  it("une partie qui n'existe plus : c'est dit, et la quitter la retire de la liste", async () => {
    const one = sheet(["gone"]);
    one.button("kept-game-back")?.props.onClick();
    await answersIn();
    expect(one.html()).toContain("Votre autre partie ne s’ouvre plus");
    expect(one.html()).not.toContain("n’est pas effacée");
    expect(one.button("kept-game-back")).toBeUndefined();
    one.button("kept-game-continue")?.props.onClick();
    expect(one.told).toEqual(["reopen", "drop", "close"]);
  });

  it("elle ne se montre qu'une fois, et jamais sans partie gardée", () => {
    const shown = (games: readonly KeptGame[]) => {
      const { desk } = deskOf(games);
      return propsOf(mountLive(KeptGameNews, { desk, lang: "fr" }).tree(), OnDemandSheet);
    };
    expect(mountLive(KeptGameGate, { desk: null, lang: "fr" }).tree()).toBeNull();
    expect(shown([])).toBeNull();
    expect(shown([{ ...GAME, told: true }])).toBeNull();
    expect(shown([{ ...GAME, told: true }, GAME])?.game).toBe(GAME);
  });
});

describe("la partie gardée dans les Réglages (ADR 0238)", () => {
  const entries = (desk: KeptDesk | null, lang: "fr" | "en" = "fr") =>
    renderToStaticMarkup(
      createElement(Kept.Provider, { value: desk }, createElement(KeptGameEntries, { lang })),
    );

  it("une ligne par partie, avec sa date ; rien sans serveur ni partie gardée", () => {
    expect(entries(null)).toBe("");
    expect(entries(deskOf([]).desk)).toBe("");
    const other = { ...GAME, session: { access: "b", refresh: "s" } };
    const html = entries(deskOf([GAME, other]).desk);
    expect(html.match(/data-testid="kept-entry"/g)).toHaveLength(2);
    expect(html).toContain("Gardée depuis le 27 décembre");
    expect(entries(deskOf([GAME]).desk, "en")).toContain("Kept since");
  });

  it("ouvrir, panne, puis partie disparue : le bouton suit", async () => {
    const { desk, told } = deskOf([GAME], ["failed", "gone"]);
    const live = mountLive(KeptGameEntry, { desk, game: GAME, lang: "fr" });
    const press = async () => {
      const button = walk(live.tree()).find((node) => node.type === "button") as Pressable;
      button.props.onClick();
      await answersIn();
      return renderToStaticMarkup(createElement("div", null, live.tree() as ReactElement));
    };
    expect(await press()).toContain('role="alert"');
    expect(await press()).toContain("Votre autre partie ne s’ouvre plus");
    await press();
    expect(told).toEqual(["reopen", "reopen", "drop"]);
  });
});
