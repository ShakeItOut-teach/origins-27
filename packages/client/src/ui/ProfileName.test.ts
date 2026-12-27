import { createPlayer, humanCard as cardOf, shownName, speciesOf, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAYER_NAME_REQUEST_MAX, elementTier } from "@o27/data";
import type { NameRequest } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { networkLine } from "../game/network.fixture";
import { named } from "../game/ownName";
import { subscriber } from "../game/subscriber";
import { GlyphButton } from "./GlyphButton";
import { propsOf, walk } from "./heldHooks.fixture";
import { NameForm } from "./NameForm";
import { NameHead } from "./NameHead";
import { PortraitCase } from "./PortraitCase";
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

type Said = object | number | "lost" | "never";
type Reply = Said | Promise<Said>;
type Field = ReactElement<ComponentProps<"input"> & ComponentProps<"button">>;

async function profile(
  replies: Reply[] = [{}],
  { tier = OPEN, name = null as string | null, isOnline = true, hidden = false } = {},
) {
  let state: PlayerState = { ...named(seen, name), tier };
  const asks: NameRequest[] = [];
  const listeners = new Set<() => void>();
  const answer = (reply: Reply): Promise<Response> => {
    if (reply instanceof Promise) return reply.then(answer);
    if (reply === "never") return new Promise(() => undefined);
    if (reply === "lost") return Promise.reject(new Error("coupure"));
    if (typeof reply === "number")
      return Promise.resolve(new Response(JSON.stringify({}), { status: reply }));
    return Promise.resolve(Response.json({ status: "done", name, nextAt: null, ...reply }));
  };
  const playerName = (request: NameRequest): Promise<Response> => {
    asks.push(request);
    return answer(replies.shift() ?? "lost");
  };
  const props: ComponentProps<typeof ProfileTab> = {
    ...{ lang: "fr", hidden, community: isOnline ? { playerName } : null, onGo: () => undefined },
    store: {
      getState: () => state,
      subscribe: subscriber(listeners),
      onRefused: () => () => undefined,
      send: () => ({ ok: true, state, events: [] }),
      renamed: (next) => {
        state = named(state, next);
      },
    },
  };
  let live = mountLive(ProfileTab, props);
  const tab = { tree: () => live.tree() };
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
    naming: () => propsOf(tab.tree(), PortraitCompose)?.naming,
    close: () => {
      live.unmount();
    },
    open: (more: Partial<typeof props> = {}) => {
      live = mountLive(ProfileTab, { ...props, ...more });
    },
    otherParty: (own: string | null = null) => {
      const next = createPlayer(8, NOW, NOW, { worldSeed: 27, slot: 4 });
      state = { ...named(withCrowd(next, { cards: [cardOf(next)] }), own), tier };
      for (const listener of listeners) listener();
      live.tree();
    },
    set: (more: Partial<typeof props>) => {
      live.set({ ...props, ...more });
    },
    figure: (isLocked: boolean) => {
      const cases = walk(composed()).filter(({ type }) => type === PortraitCase) as ReactElement<
        ComponentProps<typeof PortraitCase>
      >[];
      const one = cases.find(({ props: { choice } }) =>
        isLocked ? choice.gap !== null : choice.chosen,
      );
      if (one === undefined) throw new Error("figure absente");
      one.props.onPick();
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
    const { pencil, note } = await profile([{ nextAt: NOW + 2.5 * DAY }], { name: "Mirtal" });
    expect(pencil()).toBeNull();
    expect(note()).toContain("<strong>Votre nom</strong>");
    expect(note()).toContain("Prochain changement dans 3 j.");
  });

  it("toucher une figure efface la ligne du délai", async () => {
    const { figure, note } = await profile([{ nextAt: NOW + 2.5 * DAY }], { name: "Mirtal" });
    figure(false);
    expect(note()).toContain("Votre cellule");
    expect(note()).not.toContain("Prochain changement");
  });

  it("l'attente de la lecture se dit, aussi après Réessayer", async () => {
    const { note, composed } = await profile([500, "never"]);
    propsOf(composed(), NameHead)?.naming.retry();
    expect(note()).toContain("<strong>Votre nom</strong><span>Un instant…</span>");
    expect((await profile(["never"])).note()).toContain("Un instant…");
    expect((await profile([], { isOnline: false })).note()).not.toContain("Un instant…");
  });

  it("la lecture en panne reste dite après avoir touché une figure", async () => {
    const { figure, note } = await profile([500]);
    figure(false);
    expect(note()).toContain("Le serveur n’a pas répondu.");
    expect(note()).toContain('data-testid="name-retry"');
  });

  it("le réseau revenu, la lecture en panne se relance seule", async () => {
    const network = networkLine();
    const { asks, pencil } = await profile(["lost", {}]);
    expect(pencil()).toBeNull();
    network.back();
    await answersIn();
    expect(asks).toEqual([{}, {}]);
    expect(pencil()).not.toBeNull();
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

async function sending() {
  let release: (reply: Said) => void = () => undefined;
  const game = await profile([
    {},
    new Promise<Said>((done) => {
      release = done;
    }),
    {},
  ]);
  game.write();
  game.type("Mirtal");
  await game.send();
  const answer = async (reply: Said): Promise<void> => {
    game.tab.tree();
    release(reply);
    await answersIn();
    game.tab.tree();
  };
  return { game, answer };
}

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

  it("une figure verrouillée touchée avant ne cache pas « Nom changé »", async () => {
    const game = await profile([{}, { chosen: "done", name: "Mirtal", nextAt: NOW + 7 * DAY }]);
    game.figure(true);
    expect(game.note()).toContain("portrait-path");
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.note()).toContain("<strong>Nom changé</strong>");
    expect(game.note()).not.toContain("portrait-path");
  });

  it("une figure verrouillée touchée avant ne revient pas après Annuler", async () => {
    const game = await profile();
    game.figure(true);
    game.write();
    game.part("name-cancel").onClick?.({} as never);
    expect(game.note()).not.toContain("portrait-path");
  });

  it("réponse perdue après le changement : le nom est là, sans dire qu'il est pris", async () => {
    const game = await profile([{}, "lost", { name: "Mirtal", nextAt: NOW + 7 * DAY }]);
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.formProps()).toBeNull();
    expect(game.name()).toBe("Mirtal");
  });

  it("retour pendant l'envoi : l'attente puis le refus se disent en bas", async () => {
    const { game, answer } = await sending();
    game.formProps()?.naming.leave();
    game.figure(false);
    expect(game.note()).toContain("<strong>Votre nom</strong><span>Un instant…</span>");
    game.figure(true);
    await answer({ chosen: "taken" });
    expect(game.note()).toContain("<strong>Mirtal</strong>");
    expect(game.note()).toContain("Ce nom est déjà pris. Essayez-en un autre.");
    game.figure(false);
    expect(game.note()).not.toContain("déjà pris");
  });

  it("retour pendant l'envoi : pas de crayon avant la réponse", async () => {
    const { game, answer } = await sending();
    game.formProps()?.naming.leave();
    expect(game.pencil()).toBeNull();
    await answer({ chosen: "taken" });
    expect(game.pencil()).not.toBeNull();
    game.write();
    game.part("name-cancel").onClick?.({} as never);
    expect(game.note()).not.toContain("déjà pris");
  });

  it.each(["retour", "un autre onglet"])(
    "%s pendant l'envoi, puis réussite : le focus n'est pas redemandé",
    async (way) => {
      const { game, answer } = await sending();
      if (way === "retour") {
        game.formProps()?.naming.leave();
        expect(game.naming()?.takeFocus()).toBe(true);
      } else game.set({ hidden: true });
      await answer({ chosen: "done", name: "Mirtal", nextAt: NOW + 7 * DAY });
      game.set({ hidden: false });
      expect(game.name()).toBe("Mirtal");
      expect(game.naming()?.takeFocus()).toBe(false);
    },
  );

  it("Profil refermé pendant l'envoi, puis rouvert : l'attente, sans crayon, puis le refus avec le nom envoyé", async () => {
    const { game, answer } = await sending();
    game.close();
    game.open();
    await answersIn();
    expect(game.note()).toContain("<span>Un instant…</span>");
    expect(game.pencil()).toBeNull();
    await answer({ chosen: "taken" });
    expect(game.note()).toContain("<strong>Mirtal</strong>");
    expect(game.note()).toContain("déjà pris");
    expect(game.pencil()).not.toBeNull();
    expect(game.asks.filter((one) => "choisir" in one)).toHaveLength(1);
  });

  it("le champ n'est dit faux que si le nom l'est", async () => {
    const game = await profile([{}, 429, { chosen: "taken" }]);
    game.write();
    game.type("Mirtal!");
    expect(game.part("name-input")["aria-invalid"]).toBe(true);
    game.type("Mirtal");
    await game.send();
    expect([game.isWrong(), game.part("name-input")["aria-invalid"]]).toEqual([true, false]);
    await game.send();
    expect([game.isWrong(), game.part("name-input")["aria-invalid"]]).toEqual([true, true]);
  });

  it("renvoyer retire le refus d'avant, le suivant s'annonce", async () => {
    const game = await profile([{}, { chosen: "taken" }, "never"]);
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.said()).toBe("Ce nom est déjà pris. Essayez-en un autre.");
    await game.send();
    expect([game.said(), game.isWrong()]).toEqual([
      "Tout le monde le verra. Un changement par semaine.",
      false,
    ]);
  });

  it("pendant l'envoi : le bouton attend, un second appui ne renvoie rien, Annuler est éteint", async () => {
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
    expect(game.part("name-cancel")).toMatchObject({ children: "Annuler", disabled: true });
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

  it("refus arrivé pendant une ouverture de coffres : il se lit au retour au Profil", async () => {
    const { game, answer } = await sending();
    game.set({ hidden: true });
    game.close();
    await answer({ chosen: "taken" });
    game.open({ hidden: true });
    game.set({ hidden: false });
    expect(game.note()).toContain("<strong>Mirtal</strong>");
    expect(game.note()).toContain("déjà pris");
  });

  it("changer d'onglet après avoir vu un refus l'efface", async () => {
    const { game, answer } = await sending();
    game.formProps()?.naming.leave();
    await answer({ chosen: "taken" });
    expect(game.note()).toContain("déjà pris");
    game.set({ hidden: true });
    game.set({ hidden: false });
    expect(game.note()).not.toContain("déjà pris");
  });
});

describe("quand la partie change sans recharger", () => {
  it("Profil ouvert : le nom se relit, sans le délai de l'ancienne", async () => {
    const game = await profile([{ nextAt: NOW + 2.5 * DAY }, {}], { name: "Mirtal" });
    expect(game.note()).toContain("Prochain changement dans 3 j.");
    game.otherParty();
    expect(game.note()).toContain("Un instant…");
    await answersIn();
    expect(game.asks).toEqual([{}, {}]);
    expect(game.note()).not.toContain("Prochain changement");
    expect(game.pencil()).not.toBeNull();
  });

  it("un champ ouvert se ferme, et rien ne part", async () => {
    const game = await profile([{}, {}]);
    game.write();
    game.type("Mirtal");
    game.otherParty();
    await answersIn();
    await game.send();
    expect(game.asks).toEqual([{}, {}]);
    expect(game.formProps()).toBeNull();
    expect(game.naming()?.takeFocus()).toBe(true);
  });

  it("un champ ouvert derrière un autre onglet se ferme aussi, sans prendre le focus", async () => {
    const game = await profile([{}, {}]);
    game.write();
    game.type("Mirtal");
    game.set({ hidden: true });
    game.otherParty();
    game.set({ hidden: false });
    expect(game.formProps()).toBeNull();
    expect(game.naming()?.takeFocus()).toBe(false);
  });

  it.each<[string, Said]>([
    ["réussie", { chosen: "done", name: "Mirtal", nextAt: NOW + 7 * DAY }],
    ["refusée", { chosen: "taken" }],
  ])(
    "la réponse %s de l'ancienne ne ferme ni ne refuse l'écriture de la nouvelle",
    async (_, reply) => {
      const { game, answer } = await sending();
      game.otherParty();
      await answersIn();
      game.write();
      game.type("Nova");
      await answer(reply);
      expect(game.part("name-input").value).toBe("Nova");
      expect(game.isWrong()).toBe(false);
      expect(game.name()).not.toBe("Mirtal");
    },
  );

  it("« Nom changé » ne se dit pas sur l'autre partie", async () => {
    const done = { chosen: "done", name: "Mirtal", nextAt: NOW + 7 * DAY };
    const game = await profile([{}, done, {}]);
    game.write();
    game.type("Mirtal");
    await game.send();
    expect(game.note()).toContain("Nom changé");
    game.otherParty();
    await answersIn();
    expect(game.note()).not.toContain("Nom changé");
  });
});
