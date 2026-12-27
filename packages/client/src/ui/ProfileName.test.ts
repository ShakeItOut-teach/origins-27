import { createPlayer, humanCard as cardOf, shownName, speciesOf, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAYER_NAME_REQUEST_MAX, elementTier } from "@o27/data";
import type { NameRequest } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { named } from "../game/ownName";
import { GlyphButton } from "./GlyphButton";
import { propsOf, walk } from "./heldHooks.fixture";
import { NameForm } from "./NameForm";
import { NameHead } from "./NameHead";
import { PortraitCompose } from "./PortraitCompose";
import { PortraitNote } from "./PortraitNote";
import { ProfileTab } from "./ProfileTab";
import { Voice } from "./Voice";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
const noted = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", () => ({ noteGesture: noted }));

const OPEN = elementTier("friends");
const NOW = 5_000_000;
const DAY = 86_400_000;
const born = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
const seen = withCrowd(born, { cards: [cardOf(born)] });
const latin = speciesOf(seen).name;

type Reply = object | number | "lost" | "never";
type Field = ReactElement<ComponentProps<"input"> & ComponentProps<"button">>;

async function profile(
  replies: Reply[] = [{}],
  { tier = OPEN, name = null as string | null, isOnline = true, hidden = false } = {},
) {
  let state: PlayerState = { ...named(seen, name), tier };
  const asks: NameRequest[] = [];
  const playerName = (request: NameRequest): Promise<Response> => {
    asks.push(request);
    const reply = replies.shift() ?? "lost";
    if (reply === "never") return new Promise(() => undefined);
    if (reply === "lost") return Promise.reject(new Error("coupure"));
    if (typeof reply === "number")
      return Promise.resolve(new Response(JSON.stringify({}), { status: reply }));
    return Promise.resolve(Response.json({ status: "done", name, nextAt: null, ...reply }));
  };
  const props: ComponentProps<typeof ProfileTab> = {
    ...{ lang: "fr", hidden, community: isOnline ? { playerName } : null, onGo: () => undefined },
    store: {
      getState: () => state,
      subscribe: () => () => undefined,
      onRefused: () => () => undefined,
      send: () => ({ ok: true, state, events: [] }),
      renamed: (next) => {
        state = named(state, next);
      },
    },
  };
  const tab = mountLive(ProfileTab, props);
  await answersIn();
  const formProps = () => propsOf(tab.tree(), NameForm);
  const formTree = () => {
    const held = formProps();
    if (held === null) throw new Error("pas d'écriture en cours");
    const form = mountLive(NameForm, held);
    const tree = form.tree();
    form.unmount();
    return tree;
  };
  const composed = () => {
    const held = propsOf(tab.tree(), PortraitCompose);
    if (held === null) throw new Error("pas de Profil");
    const compose = mountLive(PortraitCompose, held);
    const tree = compose.tree();
    compose.unmount();
    return tree;
  };
  const headTree = () => {
    const held = propsOf(composed(), NameHead);
    if (held === null) return null;
    const head = mountLive(NameHead, held);
    const tree = head.tree();
    head.unmount();
    return tree;
  };
  const pencil = () => propsOf(headTree(), GlyphButton);
  const part = (id: string): Field["props"] => {
    const found = (walk(formTree()) as Field[]).find(
      (one) => one.key === null && (one.props as { "data-testid"?: string })["data-testid"] === id,
    );
    if (found === undefined) throw new Error(`${id} absent`);
    return found.props;
  };
  const html = (tree: unknown): string => renderToStaticMarkup(tree as ReactNode);
  return {
    ...{ tab, asks, formProps, pencil, part, headTree, composed },
    head: () => html(headTree()),
    form: () => html(formTree()),
    note: () => html(walk(composed()).find((node) => node.type === PortraitNote)),
    said: () =>
      /data-testid="name-said"[^>]*>(?:<svg.*?<\/svg>)?<span>([^<]*)/.exec(html(formTree()))?.[1],
    isWrong: () => html(formTree()).includes("is-wrong"),
    write: () => pencil()?.onClick(),
    type: (typed: string) => {
      formProps()?.naming.type(typed);
      tab.tree();
    },
    send: async () => {
      formProps()?.naming.send();
      tab.tree();
      await answersIn();
    },
    set: (more: Partial<typeof props>) => {
      tab.set({ ...props, ...more });
    },
    name: () => shownName(state),
  };
}

beforeEach(() => {
  noted.mockClear();
  vi.stubGlobal("window", {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    visualViewport: null,
    history: { pushState: () => undefined, back: () => undefined },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("son nom, en haut du Profil", () => {
  it("sans nom choisi : l'espèce, en italique, et un crayon", async () => {
    const { head, pencil } = await profile();
    expect(head()).toContain(`<h3 class="name-own is-species">${latin}</h3>`);
    expect(head()).not.toContain("name-species");
    expect(pencil()?.name).toBe("Changer de nom");
  });

  it("avec un nom choisi : le nom droit, l'espèce dessous", async () => {
    const { head } = await profile([{}], { name: "Mirtal" });
    expect(head()).toContain('<h3 class="name-own">Mirtal</h3>');
    expect(head()).toContain(`<p class="name-species">${latin}</p>`);
  });

  it("avant son palier, rien : ni nom, ni demande au serveur", async () => {
    const { headTree, asks } = await profile([{}], { tier: OPEN - 1 });
    expect(headTree()).toBeNull();
    expect(asks).toEqual([]);
  });

  it("tant qu'on ne sait pas si un changement est possible, pas de crayon", async () => {
    expect((await profile(["never"])).pencil()).toBeNull();
    expect((await profile([], { isOnline: false })).pencil()).toBeNull();
  });

  it("pendant la semaine, le crayon s'efface et le délai se dit en bas", async () => {
    const { pencil, note, composed } = await profile([{ nextAt: NOW + 2.5 * DAY }], {
      name: "Mirtal",
    });
    expect(pencil()).toBeNull();
    expect(note()).toContain("<strong>Votre nom</strong>");
    expect(note()).toContain("Prochain changement dans 3 j.");
    propsOf(composed(), NameHead)?.naming.hush();
    expect(note()).toContain("Votre cellule");
    expect(note()).not.toContain("Prochain changement");
  });

  it("la lecture en panne le dit, et Réessayer la relance", async () => {
    const { note, composed, pencil, asks } = await profile([500, {}]);
    expect(pencil()).toBeNull();
    expect(note()).toContain("Le serveur n’a pas répondu.");
    expect(note()).toContain("Réessayer");
    propsOf(composed(), NameHead)?.naming.retry();
    await answersIn();
    expect(asks).toEqual([{}, {}]);
    expect(pencil()).not.toBeNull();
  });
});

describe("écrire son nom", () => {
  it("le champ remplace l'onglet, vide au premier choix, et le geste est compté", async () => {
    const game = await profile();
    game.write();
    expect(propsOf(game.tab.tree(), PortraitCompose)).toBeNull();
    expect(game.part("name-input")).toMatchObject({
      ...{ value: "", maxLength: PLAYER_NAME_REQUEST_MAX, readOnly: false },
    });
    expect(game.form()).toMatch(/0\s\/\s16/);
    expect(game.said()).toBe("Tout le monde le verra. Un changement par semaine.");
    expect(noted).toHaveBeenCalledWith("nameEdit");
  });

  it("le champ a un libellé, et ce qui se dit dessous lui est relié", async () => {
    const game = await profile();
    game.write();
    const id = game.part("name-input").id ?? "?";
    expect(game.form()).toContain(`<label class="name-label" for="${id}">Votre nom</label>`);
    expect(game.part("name-input")["aria-describedby"]).toBe(`${id}-said`);
    expect(game.form()).toMatch(new RegExp(`id="${id}-said" role="status"`));
  });

  it("une limite se dit pendant la frappe : en corail si c'est faux, doucement si ce n'est pas fini", async () => {
    const game = await profile();
    game.write();
    game.type("Mi");
    expect([game.said(), game.isWrong()]).toEqual(["Il faut au moins 3 caractères.", false]);
    game.type("Mirtal!");
    expect(game.isWrong()).toBe(true);
    game.type("Mirtal");
    expect([game.said(), game.isWrong()]).toEqual([
      "Tout le monde le verra. Un changement par semaine.",
      false,
    ]);
  });

  it.each([
    ["", "Il faut au moins 3 caractères."],
    ["Mi", "Il faut au moins 3 caractères."],
    ["Mirtal des Abysses", "16 caractères au plus."],
    ["1234", "Il faut au moins deux lettres."],
  ])("« %s » ne part pas : le nom reste, la raison est en corail", async (typed, said) => {
    const game = await profile();
    game.write();
    game.type(typed);
    await game.send();
    expect(game.asks).toEqual([{}]);
    expect(game.part("name-input")).toMatchObject({ value: typed, "aria-invalid": true });
    expect([game.said(), game.isWrong()]).toEqual([said, true]);
  });

  it.each<[Reply, string]>([
    [{ chosen: "reserved" }, "Ce nom est réservé à l’équipe du jeu. Essayez-en un autre."],
    [{ chosen: "latin" }, "Ce nom est celui d’un organisme du jeu. Essayez-en un autre."],
    [{ chosen: "insult" }, "Ce nom n’est pas permis. Essayez-en un autre."],
    [{ chosen: "taken" }, "Ce nom est déjà pris. Essayez-en un autre."],
    [
      { chosen: "sanctioned" },
      "Vous avez reçu un avertissement\u00A0: pas de nouveau nom cette saison.",
    ],
    [{ chosen: "tooSoon", nextAt: NOW + 2.5 * DAY }, "Prochain changement dans 3 j."],
  ])("le serveur refuse par %o : le nom reste, la raison est dite", async (reply, said) => {
    const game = await profile([{}, reply]);
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.part("name-input").value).toBe("Mirtal");
    expect(game.said()).toBe(said);
    expect(game.name()).toBe(latin);
    game.type("Mirtala");
    expect(game.isWrong()).toBe(false);
  });

  it("choisi : retour au Profil, le nouveau nom, et « Nom changé »", async () => {
    const game = await profile([{}, { chosen: "done", name: "Mirtal", nextAt: NOW + 7 * DAY }]);
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.asks.at(-1)).toEqual({ choisir: "Mirtal" });
    expect(game.formProps()).toBeNull();
    expect(game.head()).toContain(">Mirtal</h3>");
    expect(game.pencil()).toBeNull();
    expect(game.note()).toContain("<strong>Nom changé</strong>");
    expect(game.note()).toContain("Prochain changement dans 7 j.");
    expect(propsOf(game.tab.tree(), Voice)?.children).toBe("Nom changé");
    game.set({ hidden: true });
    game.set({ hidden: false });
    expect(game.note()).toContain("<strong>Votre nom</strong>");
  });

  it("réponse perdue après le changement : le nom est là, sans dire qu'il est pris", async () => {
    const game = await profile([{}, "lost", { name: "Mirtal", nextAt: NOW + 7 * DAY }]);
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.formProps()).toBeNull();
    expect(game.name()).toBe("Mirtal");
  });

  it("pendant l'envoi : le bouton attend, un second appui ne renvoie rien, Annuler ne fait rien", async () => {
    const game = await profile([{}, "never"]);
    game.write();
    game.type("Mirtal");
    await game.send();
    await game.send();
    expect(game.asks).toHaveLength(2);
    expect(game.part("name-choose")).toMatchObject({
      ...{ "aria-disabled": true, children: "Choisir ce nom…" },
    });
    expect(game.part("name-input").readOnly).toBe(true);
    expect(game.part("name-cancel").children).toBe("Annuler");
    game.part("name-cancel").onClick?.({} as never);
    expect(game.formProps()).not.toBeNull();
  });

  it("Annuler rend le Profil sans rien envoyer, et rend le focus une seule fois", async () => {
    const game = await profile();
    game.write();
    game.type("Mirtal");
    game.part("name-cancel").onClick?.({} as never);
    expect(game.asks).toEqual([{}]);
    const naming = propsOf(game.tab.tree(), PortraitCompose)?.naming;
    expect([naming?.takeFocus(), naming?.takeFocus()]).toEqual([true, false]);
    game.write();
    expect(game.part("name-input").value).toBe("");
  });

  it("son nom actuel est déjà dans le champ ; le renvoyer tel quel revient au Profil", async () => {
    const game = await profile([{}], { name: "Mirtal" });
    game.write();
    expect(game.part("name-input").value).toBe("Mirtal");
    await game.send();
    expect(game.asks).toEqual([{}]);
    expect(game.formProps()).toBeNull();
  });

  it("une écriture en cours survit à un passage par un autre onglet", async () => {
    const game = await profile();
    game.write();
    game.type("Mirtal");
    game.set({ hidden: true });
    expect(game.tab.tree()).toBeNull();
    game.set({ hidden: false });
    expect(game.part("name-input").value).toBe("Mirtal");
  });
});
