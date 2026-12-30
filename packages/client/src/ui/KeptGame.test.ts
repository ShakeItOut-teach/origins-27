import type * as React from "react";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Account } from "../game/api";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { noteGesture } from "../game/gestures";
import { Kept } from "../game/keptDesk";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame, Reopening } from "../game/keptGames";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { useReopening } from "../game/useReopening";
import { AccountLink, LinkNote } from "./AccountLink";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { propsOf, walk } from "./heldHooks.fixture";
import { KeptGameBack } from "./KeptGameBack";
import { KeptGameEntries, KeptGameEntry, KeptGameList } from "./KeptGameEntries";
import { KeptGameGate, KeptGameInTurn, KeptGameNews } from "./KeptGameGate";
import { KeptGameSheet } from "./KeptGameSheet";
import { LinkArrivalSheet } from "./LinkArrivalSheet";
import { KeptGameSheet as OnDemandSheet } from "./OnDemandViews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../game/gestures", () => ({ noteGesture: vi.fn() }));

let covered = false;
let look = (): void => undefined;

beforeEach(() => {
  covered = false;
  vi.mocked(noteGesture).mockClear();
  vi.stubGlobal("document", { body: {}, querySelector: () => (covered ? {} : null) });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(run: () => void) {
        look = run;
      }
      observe = (): void => undefined;
      disconnect = (): void => undefined;
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const GAME: KeptGame = {
  session: { access: "a", refresh: "r" },
  since: Date.parse("2026-12-27T12:00:00Z"),
  told: false,
};

const PLACES = [
  ["fr", "ici ou dans un autre navigateur", "donnez-le dans un autre navigateur"],
  ["en", "here or in another browser", "give it in another browser"],
] as const;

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
      canReopen: () => true,
      reopen: () => {
        told.push("reopen");
        return Promise.resolve(answers.shift() ?? "failed");
      },
    },
  };
  return { desk, told };
}

function expand(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(expand);
  if (!isValidElement<{ readonly children?: unknown }>(node)) return node;
  if (typeof node.type === "function")
    return expand((node.type as (props: unknown) => unknown)(node.props));
  return { ...node, props: { ...node.props, children: expand(node.props.children) } };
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
    expect(sheet().dialog().isFront).toBe(true);
    const fr = sheet().html();
    expect(fr).toContain("Votre partie d’avant est gardée");
    expect(fr).toContain("n’est pas effacée");
    expect(fr).toContain("onglet Réglages");
    expect(fr).not.toContain("Ce courriel");
    const en = sheet([], "en").html();
    expect(en).toContain("is not erased");
    expect(en).not.toContain("This email");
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

  it("la croix ronde ferme la fenêtre comme « Continuer » (G-17)", async () => {
    const one = sheet(["gone"]);
    propsOf(one.dialog().body, GlyphClose)?.onClose();
    expect(one.told).toEqual(["close"]);
    one.button("kept-game-back")?.props.onClick();
    await answersIn();
    propsOf(one.dialog().body, GlyphClose)?.onClose();
    expect(one.told).toEqual(["close", "reopen", "drop", "close"]);
  });

  it("rouvrir est un bouton discret, pas un lien (G-10)", () => {
    expect(sheet().button("kept-game-back")?.props).toMatchObject({ "data-kind": "quiet" });
    expect(sheet().button("kept-game-continue")?.props).toMatchObject({ "data-kind": "main" });
  });

  it("la fenêtre montrée se compte une fois, même si le joueur rouvre sa partie", async () => {
    const one = sheet(["opened"]);
    one.html();
    one.button("kept-game-back")?.props.onClick();
    await answersIn();
    one.html();
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["keptGameSeen"]]);
  });

  it("un appareil plein se dit, sans accuser le serveur", async () => {
    const one = sheet(["full"]);
    one.button("kept-game-back")?.props.onClick();
    await answersIn();
    expect(one.html()).toContain("n’a pas pu enregistrer");
    expect(one.html()).not.toContain("serveur");
  });

  it("rouvrir : les boutons attendent, une panne se dit et se retente, puis la partie s'ouvre", async () => {
    const one = sheet(["failed", "opened"]);
    one.button("kept-game-back")?.props.onClick();
    expect(one.button("kept-game-back")?.props.disabled).toBe(true);
    expect(one.button("kept-game-continue")?.props.disabled).not.toBe(true);
    expect(one.html()).toContain("Rouvrir ma partie d’avant…");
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
    expect(one.html()).toContain("liée à un courriel");
    expect(one.button("kept-game-back")).toBeUndefined();
    one.button("kept-game-continue")?.props.onClick();
    expect(one.told).toEqual(["reopen", "drop", "close"]);
  });

  const inTurn = (games: readonly KeptGame[]) => {
    const { desk, told } = deskOf(games);
    const news = mountLive(KeptGameNews, { desk, lang: "fr" });
    const props = propsOf(news.tree(), KeptGameInTurn);
    const turn = props === null ? null : mountLive(KeptGameInTurn, props);
    const shown = () => propsOf(turn?.tree(), OnDemandSheet);
    return { desk, told, news, shown };
  };

  it("elle ne se montre qu'une fois, et jamais sans partie gardée", () => {
    expect(mountLive(KeptGameGate, { desk: null, lang: "fr" }).tree()).toBeNull();
    expect(inTurn([]).shown()).toBeNull();
    expect(inTurn([{ ...GAME, told: true }]).shown()).toBeNull();
    expect(inTurn([{ ...GAME, told: true }, GAME]).shown()?.game).toBe(GAME);
  });

  it("la fenêtre attend la réponse du lien et que l'écran soit libre", async () => {
    let done = false;
    const link = mountLive(LinkArrivalSheet, {
      ...{ lang: "fr" as const, link: Promise.resolve("expired" as const) },
      onDone: () => {
        done = true;
      },
      onRetry: () => undefined,
    });
    expect(link.tree()).toMatchObject({ props: { "data-sheet-wait": "" } });
    covered = true;
    const { shown } = inTurn([GAME]);
    expect(shown()).toBeNull();
    await answersIn();
    expect(propsOf(link.tree(), Dialog)?.testId).toBe("link-arrival");
    look();
    expect(shown()).toBeNull();
    propsOf(link.tree(), Dialog)?.close?.onClose();
    expect(done).toBe(true);
    covered = false;
    look();
    expect(shown()?.game).toBe(GAME);
  });

  it("le morceau absent : fermer la panne ne marque pas la nouvelle comme lue", () => {
    const { desk, told, news, shown } = inTurn([GAME]);
    const props = shown();
    if (props === null) throw new Error("fenêtre absente");
    const { onDismiss } = OnDemandSheet(props).props as { readonly onDismiss: () => void };
    onDismiss();
    expect(told).toEqual([]);
    expect(news.tree()).toBeNull();
    expect(noteGesture).not.toHaveBeenCalled();
    const later = mountLive(KeptGameNews, { desk, lang: "fr" });
    expect(propsOf(later.tree(), KeptGameInTurn)?.game).toBe(GAME);
  });
});

describe("rouvrir, puis partir avant la réponse (ADR 0238)", () => {
  it("fermer pendant l'ouverture : rien ne se recharge", async () => {
    const asked: (() => boolean)[] = [];
    const { desk, told } = deskOf([GAME]);
    const reopen: KeptDesk["games"]["reopen"] = (_, isWanted = () => true) => {
      asked.push(isWanted);
      return answersIn().then(() => (isWanted() ? "opened" : "left"));
    };
    const watched = { ...desk, games: { ...desk.games, reopen } };
    const stays = mountLive(useReopening, watched);
    (stays.tree() as ReturnType<typeof useReopening>).open(GAME);
    expect(asked[0]?.()).toBe(true);
    stays.unmount();
    expect(asked[0]?.()).toBe(false);
    await answersIn();
    await answersIn();
    expect(told).toEqual([]);
  });
});

describe("avant de recevoir un lien (ADR 0238)", () => {
  const { desk } = deskOf([]);
  const shut = { ...desk, games: { ...desk.games, canReopen: () => false } };
  const note = (value: KeptDesk | null, lang: "fr" | "en") =>
    renderToStaticMarkup(
      createElement(Kept.Provider, { value }, createElement(LinkNote, { lang })),
    );

  it.each([
    ["fr", "qui restera gardée sur cet appareil", "que vous risquez de ne plus pouvoir rouvrir"],
    ["en", "which stays kept on this device", "which you may not be able to open again"],
  ] as const)(
    "avant l'envoi du lien, la phrase ne promet la partie d'ici que là où elle se rouvre : %s",
    (lang, promise, warning) => {
      expect(note(desk, lang)).toContain(promise);
      expect(note(null, lang)).toContain(promise);
      expect(note(shut, lang)).toContain(warning);
      expect(note(shut, lang)).not.toContain(promise);
    },
  );

  it("le formulaire du lien porte cette phrase", async () => {
    const account = { whoAmI: () => Promise.resolve(null) } as unknown as Account;
    const onBusy = () => undefined;
    const live = mountLive(AccountLink, { account, lang: "fr", shown: true, busy: false, onBusy });
    await answersIn();
    expect(propsOf(live.tree(), LinkNote)).toEqual({ lang: "fr" });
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
    const other = { ...GAME, since: 1, session: { access: "b", refresh: "s" } };
    const html = entries(deskOf([GAME, other]).desk);
    expect(html.match(/data-testid="kept-entry"/g)).toHaveLength(2);
    expect(html).toContain("Gardée depuis le 27 décembre");
    expect(entries(deskOf([GAME]).desk, "en")).toContain("Kept since");
  });

  function entry(outcomes: readonly Reopening[], isAlone = false, lang: "fr" | "en" = "fr") {
    const { desk, told } = deskOf([GAME], outcomes);
    const live = mountLive(KeptGameEntry, { desk, game: GAME, lang, isAlone });
    const html = () =>
      renderToStaticMarkup(createElement("div", null, live.tree() as ReactElement));
    const button = (id: string) =>
      walk(expand(live.tree())).find(
        (node) => (node.props as { "data-testid"?: string })["data-testid"] === id,
      ) as Pressable | undefined;
    const press = (id: string): void => {
      const found = button(id);
      if (found === undefined) throw new Error(`${id} absent`);
      found.props.onClick();
    };
    return { told, html, button, press };
  }

  it("sans partie ouverte ici, rien ne parle de celle du moment (ADR 0237)", async () => {
    const [alone, usual] = [entry(["gone"], true), entry(["gone"])];
    expect(usual.html()).toContain("à sa place");
    expect(alone.html()).toMatch(/Gardée depuis le [^.<]+\.</);
    alone.press("kept-open");
    usual.press("kept-open");
    await answersIn();
    expect(usual.html()).toContain("maintenant ne change pas");
    expect(alone.html()).toContain("ne s’ouvre plus");
    expect(alone.html()).not.toContain("maintenant ne change pas");
  });

  it.each(PLACES)(
    "une partie morte n'envoie vers « Ma partie » d'ici que là où elle existe (%s)",
    async (lang, both, away) => {
      const [alone, usual] = [entry(["gone"], true, lang), entry(["gone"], false, lang)];
      alone.press("kept-open");
      usual.press("kept-open");
      await answersIn();
      expect(alone.html()).toContain(away);
      expect(alone.html()).not.toContain(both);
      expect(usual.html()).toContain(both);
    },
  );

  it("ouvrir, attente, panne, puis partie disparue : le bouton suit", async () => {
    const one = entry(["failed", "gone"]);
    one.press("kept-open");
    expect(one.button("kept-open")?.props.disabled).toBe(true);
    expect(one.html()).toContain("Ouvrir cette partie…");
    await answersIn();
    expect(one.html()).toContain('role="alert"');
    expect(one.button("kept-open")?.props.disabled).toBe(false);
    one.press("kept-open");
    await answersIn();
    expect(one.html()).toContain("Votre autre partie ne s’ouvre plus");
    expect(one.html()).toContain("Retirer de la liste");
    one.press("kept-drop");
    expect(one.told).toEqual(["reopen", "reopen", "drop"]);
  });

  it("retirer une partie gardée, après confirmation, l'ôte de l'appareil", () => {
    const one = entry([]);
    one.press("kept-forget");
    expect(one.html()).toContain("sera perdue pour de bon");
    expect(one.html().indexOf("kept-forget-no")).toBeLessThan(
      one.html().indexOf("kept-forget-yes"),
    );
    expect(one.button("kept-forget-yes")?.props).toMatchObject({ "data-kind": "danger" });
    one.press("kept-forget-no");
    expect(one.button("kept-open")).toBeDefined();
    expect(one.told).toEqual([]);
    one.press("kept-forget");
    one.press("kept-forget-yes");
    expect(one.told).toEqual(["drop"]);
  });

  it("devant « Retirer », le retour garde la partie (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const one = entry([]);
    one.press("kept-forget");
    expect(one.button("kept-forget-yes")).toBeDefined();
    device.back();
    expect(one.button("kept-forget-yes")).toBeUndefined();
    expect(one.button("kept-open")).toBeDefined();
    expect(one.told).toEqual([]);
  });

  it("la partie disparue est dite à voix haute, dans la fenêtre et dans les Réglages", async () => {
    const said = (html: string) => /role="alert">([^<]*)</.exec(html)?.[1];
    const window = sheet(["gone"]);
    window.button("kept-game-back")?.props.onClick();
    const line = entry(["gone"]);
    line.press("kept-open");
    await answersIn();
    for (const html of [window.html(), line.html()]) {
      expect(said(html)).toContain("n’a plus accès à votre autre partie");
      expect(said(html)).toContain("ne change pas");
    }
    expect(line.html()).not.toContain("Gardée depuis");
  });

  it("un appareil plein : c'est dit, et la ligne garde sa clé quand le jeton change", async () => {
    const one = entry(["full"]);
    one.press("kept-open");
    await answersIn();
    expect(one.html()).toContain("n’a pas pu enregistrer");
    const keyOf = (game: KeptGame) => {
      const rows = mountLive(KeptGameList, { desk: deskOf([game]).desk, lang: "fr" }).tree();
      return walk(rows)[0]?.key;
    };
    expect(keyOf({ ...GAME, session: { access: "b", refresh: "neuf" } })).toBe(keyOf(GAME));
  });

  it("deux parties gardées le même jour se distinguent par l'heure", () => {
    const later = { ...GAME, since: GAME.since + 65 * 60_000 };
    for (const lang of ["fr", "en"] as const) {
      const said = [GAME, later].map((game) => entries(deskOf([game]).desk, lang));
      expect(said[0]).not.toBe(said[1]);
    }
  });
});

describe("la partie gardée quand la session est perdue (ADR 0238)", () => {
  it("attente, panne, partie disparue : le bouton suit", async () => {
    const { desk, told } = deskOf([GAME], ["failed", "gone"]);
    const live = mountLive(KeptGameBack, { desk, game: GAME, lang: "fr" });
    const html = () => renderToStaticMarkup(live.tree() as ReactElement);
    const button = () =>
      walk(live.tree()).find((node) => node.type === "button") as Pressable | undefined;
    button()?.props.onClick();
    expect(button()?.props.disabled).toBe(true);
    expect(html()).toContain("Rouvrir ma partie d’avant…");
    await answersIn();
    expect(html()).toContain("Le serveur n’a pas répondu");
    button()?.props.onClick();
    await answersIn();
    expect(html()).toContain("n’a plus accès à votre autre partie");
    button()?.props.onClick();
    expect(told).toEqual(["reopen", "reopen", "drop"]);
  });

  it.each(PLACES)(
    "la fiche qui bloque le jeu n'envoie pas « ici » (%s)",
    async (lang, both, away) => {
      const live = mountLive(KeptGameBack, {
        desk: deskOf([GAME], ["gone"]).desk,
        game: GAME,
        lang,
      });
      const button = walk(live.tree()).find((node) => node.type === "button") as
        Pressable | undefined;
      button?.props.onClick();
      await answersIn();
      const html = renderToStaticMarkup(live.tree() as ReactElement);
      expect(html).toContain(away);
      expect(html).not.toContain(both);
    },
  );
});
