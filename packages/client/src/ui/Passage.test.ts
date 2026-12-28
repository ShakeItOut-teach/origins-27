import type * as React from "react";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enLink, frLink } from "@o27/data";
import type { KeptDesk } from "../game/keptDesk";
import { mountLive } from "../game/liveHooks.fixture";
import type { PassageDesk, PassageView } from "../game/passageDesk";
import type { PassageDoor } from "../game/passageDoor";
import type { PassageSide } from "../game/passageText";
import type { Lang } from "../game/text";
import { walk } from "./heldHooks.fixture";
import { InstallEntry } from "./InstallEntry";
import { PassageInstall } from "./PassageInstall";
import { PassageScreen } from "./PassageScreen";
import { PassageType } from "./PassageType";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("./OnDemandViews", async (original) => ({
  ...(await original<object>()),
  PassageInstall: (await import("./PassageInstall")).PassageInstall,
}));

let ticks: (() => void)[] = [];
let visibility = "visible";

beforeEach(() => {
  ticks = [];
  visibility = "visible";
  const nothing = (): void => undefined;
  const listens = { addEventListener: nothing, removeEventListener: nothing };
  vi.stubGlobal("window", {
    ...listens,
    visualViewport: null,
    setInterval: (run: () => void) => ticks.push(run),
    clearInterval: () => (ticks = []),
  });
  vi.stubGlobal("document", {
    ...listens,
    get visibilityState() {
      return visibility;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const NOW = Date.UTC(2026, 11, 27, 12);
const HERE = { name: "Corail", level: 9, since: Date.UTC(2026, 11, 2, 12) };
const COMING = { name: null, level: null, since: Date.UTC(2026, 11, 20, 12) };
const CHOICE: PassageView = { kind: "choice", coming: COMING, here: HERE };

type Pressable = ReactElement<{
  readonly disabled?: boolean;
  readonly "data-kind"?: string;
  readonly "data-testid"?: string;
  readonly onClick: () => void;
}>;

function kept(count = 0, canReopen = true): KeptDesk {
  const session = { access: "a", refresh: "r" };
  const games = Array.from({ length: count }, (_, at) => ({
    session,
    since: NOW + at,
    told: true,
  }));
  return {
    onOpened: () => undefined,
    games: { list: () => games, canReopen: () => canReopen, subscribe: () => () => undefined },
  } as unknown as KeptDesk;
}

const pressables = (tree: unknown): readonly Pressable[] =>
  walk(tree).filter(
    ({ type, props }) => type === "button" && "onClick" in props,
  ) as readonly unknown[] as readonly Pressable[];

interface More {
  readonly side?: PassageSide;
  readonly lang?: Lang;
  readonly busy?: boolean;
  readonly canReopen?: boolean;
}

function open(view: PassageView, more: More = {}) {
  const { side = "app", lang = "fr", busy = false, canReopen = true } = more;
  const asked: string[] = [];
  const note =
    (name: string) =>
    (...said: readonly unknown[]): void => {
      asked.push([name, ...said.filter((one) => one !== "cancel")].join(" "));
    };
  const desk = {
    ...{ view: () => view, busy: () => busy, subscribe: () => () => undefined },
    ...Object.fromEntries(
      (["find", "play", "close", "pick", "unpick", "erase", "look", "give", "cancel"] as const).map(
        (name) => [name, note(name)],
      ),
    ),
    ...{ bringBack: note("bringBack"), retry: note("retry"), poll: note("poll") },
  } as unknown as PassageDesk;
  const props = { desk, words: { lang, side }, now: () => NOW, kept: kept(1, canReopen) };
  const html = renderToStaticMarkup(createElement(PassageScreen, props));
  const shown = mountLive(PassageScreen, props).tree() as ReactElement<object>;
  const part = mountLive(shown.type as (props: object) => unknown, shown.props).tree();
  const inner =
    isValidElement(part) && typeof part.type === "function" && pressables(part).length === 0
      ? mountLive(part.type as (props: object) => unknown, part.props as object).tree()
      : part;
  const buttons = pressables(inner);
  const press = (id: string): void => {
    const found = buttons.find(({ props: { "data-testid": known } }) => known === id);
    if (found === undefined) throw new Error(`${id} absent`);
    found.props.onClick();
  };
  return { html, shown, asked, buttons, press };
}

describe("effacer la partie qu'on ne garde pas (ADR 0237)", () => {
  it("le choix montre les deux parties, dit que l'autre sera effacée, sans bouton pressant", () => {
    const { html, buttons, asked, press } = open(CHOICE);
    expect(html).toContain("L’autre sera effacée pour de bon");
    expect(html).toContain("Corail");
    expect(html).toContain("Noyau niveau 9, commencée le 2 décembre");
    expect(html).toContain("Partie sans nom");
    expect(html).toContain("Commencée le 20 décembre");
    expect(buttons.map(({ props }) => props["data-kind"])).toEqual(["quiet", "quiet", "link"]);
    press("passage-keep-coming");
    press("passage-keep-here");
    press("passage-later");
    expect(asked).toEqual(["pick coming", "pick here", "close"]);
  });

  it.each([
    ["coming", "Corail", "de l’application", "Noyau niveau 9, commencée le 2 décembre"],
    ["here", "Partie sans nom", "du navigateur", "Commencée le 20 décembre"],
  ] as const)("garder « %s » : la confirmation nomme l'autre", (keep, name, of, facts) => {
    const { html, buttons, asked, press } = open({
      ...{ kind: "erase", keep, coming: COMING, here: HERE },
    });
    expect(html).toMatch(new RegExp(`<h1[^>]*>Effacer «\u00a0${name}\u00a0»\u00a0\\?</h1>`));
    expect(html).toContain(`C’est la partie ${of}. ${facts}.`);
    expect(buttons.map(({ props }) => [props["data-testid"], props["data-kind"]])).toEqual([
      ["passage-erase-no", "main"],
      ["passage-erase-yes", "danger"],
    ]);
    press("passage-erase-no");
    expect(asked).toEqual(["unpick"]);
    press("passage-erase-yes");
    expect(asked).toEqual(["unpick", "erase"]);
  });

  it("pendant l'attente, aucun bouton ne part deux fois", () => {
    for (const view of [CHOICE, { ...CHOICE, kind: "erase", keep: "here" }] as PassageView[]) {
      const { buttons } = open(view, { busy: true });
      expect(buttons.length).toBeGreaterThan(1);
      expect(buttons.every(({ props }) => props.disabled === true)).toBe(true);
    }
  });
});

describe("les autres écrans du passage", () => {
  it("le code se lit, se dit chiffre par chiffre, et dit combien de temps il sert", () => {
    const { html } = open({ kind: "code", code: "12345678", until: NOW + 9 * 60_000 - 1 });
    expect(html).toContain("1234\u00a05678");
    expect(html).toContain('aria-label="1 2 3 4 5 6 7 8"');
    expect(html).toContain("encore 9\u00a0min");
  });

  it("un code déjà fini ne promet jamais zéro minute", () => {
    expect(open({ kind: "code", code: "12345678", until: NOW - 1 }).html).toContain("1\u00a0min");
  });

  it.each([
    ["fr", 0, "demandé il y a moins d’une minute.", "0"],
    ["fr", 2, "demandé il y a 2\u00a0min.", "moins"],
    ["en", 0, "requested less than a minute ago.", "0"],
    ["en", 2, "requested 2\u00a0min ago.", "less"],
  ] as const)(
    "un code demandé (%s, %i min) ne dit jamais zéro minute",
    (lang, minutes, said, not) => {
      const by = { access: "a", refresh: "r" };
      const { html } = open({ kind: "confirm", code: "12345674", minutes, by }, { lang });
      const text = /passage-text"[^>]*>([^<]+)/.exec(html)?.[1] ?? "";
      expect(text).toContain(said);
      expect(text).not.toContain(not);
    },
  );

  it("la dernière minute du code s'écrit juste en anglais", () => {
    const { html } = open({ kind: "code", code: "12345678", until: NOW + 1 }, { lang: "en" });
    expect(html).toContain("still works for 1\u00a0min.");
    expect(html).not.toContain("minutes");
  });

  it("emporter prévient avant, et « Non » garde la partie ici", () => {
    const { html, press, asked } = open(
      { kind: "confirm", code: "12345678", minutes: 2, by: { access: "a", refresh: "r" } },
      { side: "browser" },
    );
    expect(html).toContain("quitter ce navigateur");
    expect(html).toContain("c’est lui qui aura votre partie");
    press("passage-no");
    press("passage-yes");
    expect(asked).toEqual(["close", "give 12345678"]);
  });

  it("après le départ : la ramener, les parties gardées, jamais une nouvelle partie", () => {
    const { html, asked, press } = open({ kind: "gone" }, { side: "browser" });
    expect(html).toContain("Votre partie est dans l’application");
    expect(html).toContain("kept-open");
    expect(html).not.toContain("à sa place");
    expect(html).not.toContain("nouvelle partie");
    expect(html).not.toContain("Commencer");
    press("passage-back");
    expect(asked).toEqual(["bringBack"]);
  });

  it.each([
    [{ kind: "ask" }, ["passage-find", "passage-play"], ["find", "play"]],
    [{ kind: "ready", until: NOW + 60_000 }, ["passage-cancel"], ["cancel"]],
    [{ kind: "expired" }, ["passage-again"], ["find"]],
    [{ kind: "done", stayed: false, notify: false }, ["passage-play"], ["play"]],
    [{ kind: "done", stayed: true, notify: true }, ["passage-play"], ["play"]],
    [{ kind: "refused", keep: "coming" }, ["passage-play"], ["play"]],
    [{ kind: "refused", keep: "here" }, ["passage-play"], ["play"]],
    [{ kind: "failed", closes: false, full: false }, ["passage-retry"], ["retry"]],
    [{ kind: "failed", closes: false, full: true }, ["passage-retry"], ["retry"]],
  ] as unknown as readonly (readonly [PassageView, string[], string[]])[])(
    "%o : chaque bouton fait ce qu'il dit",
    (view, ids, said) => {
      const { buttons, asked } = open(view);
      expect(buttons.map(({ props }) => props["data-testid"])).toEqual(ids);
      for (const button of buttons) button.props.onClick();
      expect(asked).toEqual(said);
    },
  );

  it.each([
    [
      "fr",
      "Vous retrouvez la partie",
      "Celle du navigateur est gardée",
      "Rouvrir ma partie d’avant",
    ],
    [
      "en",
      "You are back in the game",
      "The one in the browser is kept",
      "Open my previous game again",
    ],
  ] as const)(
    "la partie d'ici ne s'ouvre plus : l'écran dit où est l'autre, et comment la rouvrir (%s)",
    (lang, back, other, way) => {
      const refused = (keep: "coming" | "here", canReopen = true) =>
        open({ kind: "refused", keep }, { lang, canReopen }).html;
      expect(refused("coming")).toContain(back);
      expect(refused("coming")).not.toContain(other);
      expect(refused("here")).not.toContain(back);
      expect(refused("here")).toContain(other);
      expect(refused("here")).toContain(way);
      expect((lang === "fr" ? frLink : enLink)["link.kept.back"]).toBe(way);
      expect(refused("here", false)).toContain(other);
      expect(refused("here", false)).not.toContain(way);
    },
  );

  it.each([
    ["fr", "déjà ici", "du navigateur s’efface", "plus dans"],
    ["en", "already here", "in the browser is being erased", "no longer in"],
  ] as const)(
    "garder celle d'ici : l'écran de fin dit laquelle reste (%s)",
    (lang, kept, lost, not) => {
      const { html } = open({ kind: "done", stayed: true, notify: true }, { lang });
      expect(html).toContain(kept);
      expect(html).toContain(lost);
      expect(html).not.toContain(not);
      expect(html).not.toContain("notifications");
    },
  );

  it("l'arrivée ne parle des notifications que si elles sont ouvertes, et dans l'application", () => {
    const told = (notify: boolean, side: PassageSide) =>
      open({ kind: "done", stayed: false, notify }, { side }).html.includes("notifications");
    expect(told(true, "app")).toBe(true);
    expect(told(false, "app")).toBe(false);
    expect(told(true, "browser")).toBe(false);
  });

  it("un code faux se dit sans rien envoyer ; un code juste part", () => {
    const { shown, asked } = open({ kind: "type", code: "", refusal: null }, { side: "browser" });
    const typing = mountLive(PassageType, shown.props as Parameters<typeof PassageType>[0]);
    const find = (type: string) =>
      walk(typing.tree()).find((node) => node.type === type)?.props as unknown as {
        readonly onChange: (event: { readonly target: { readonly value: string } }) => void;
        readonly onSubmit: (event: { readonly preventDefault: () => void }) => void;
      };
    const enter = (value: string): void => {
      find("input").onChange({ target: { value } });
      find("form").onSubmit({ preventDefault: () => undefined });
    };
    enter("1234 5678");
    expect(asked).toEqual([]);
    const wrong = renderToStaticMarkup(typing.tree() as ReactElement);
    expect(wrong).toContain("Ce code n’est affiché nulle part");
    expect(wrong).toContain('aria-invalid="true"');
    enter("1234 5674");
    expect(asked).toEqual(["look 12345674"]);
  });

  it("l'écran redemande où en est le passage, sauf quand la page est cachée", () => {
    const { asked } = open({ kind: "code", code: "12345678", until: NOW });
    ticks[0]?.();
    visibility = "hidden";
    ticks[0]?.();
    expect(asked).toEqual(["poll"]);
  });

  it("une panne au milieu d'un départ ne se ferme pas ; avant, si", () => {
    const closes = (yes: boolean) =>
      open({ kind: "failed", closes: yes, full: false }).html.includes('aria-label="Fermer"');
    expect(closes(false)).toBe(false);
    expect(closes(true)).toBe(true);
  });

  it.each([
    ["fr", "Libérez de la place", "connexion"],
    ["en", "Free up some space", "connection"],
  ] as const)("un appareil plein n'accuse pas la connexion (%s)", (lang, told, wrong) => {
    const { html } = open({ kind: "failed", closes: true, full: true }, { lang });
    expect(html).toContain(told);
    expect(html).not.toContain(wrong);
  });

  it("chaque écran a un titre et aucun texte à trou, dans les deux langues", () => {
    const views: readonly PassageView[] = [
      ...(["ask", "expired", "gone"] as const).map((kind) => ({
        kind,
      })),
      ...[true, false].map((stayed) => ({ kind: "done" as const, stayed, notify: true })),
      ...(["coming", "here"] as const).map((keep) => ({ kind: "refused" as const, keep })),
      { kind: "code", code: "12345678", until: NOW },
      { kind: "ready", until: NOW },
      { kind: "type", code: "", refusal: null },
      ...(["wrong", "expired", "same", "tooMany", "changed"] as const).map((refusal) => ({
        ...{ kind: "type" as const, code: "12345678", refusal },
      })),
      { kind: "confirm", code: "12345678", minutes: 1, by: { access: "a", refresh: "r" } },
      ...[true, false].map((full) => ({ kind: "failed" as const, closes: true, full })),
      CHOICE,
      { kind: "erase", keep: "coming", coming: COMING, here: HERE },
    ];
    for (const lang of ["fr", "en"] as const)
      for (const side of ["app", "browser"] as const)
        for (const view of views) {
          const { html } = open(view, { lang, side });
          expect(html, `${lang} ${view.kind}`).toMatch(/<h1[^>]*>[^<]+<\/h1>/);
          expect(html, `${lang} ${view.kind}`).not.toMatch(/[{}]|undefined/);
        }
  });
});

describe("l'entrée des Réglages", () => {
  const entry = (door: PassageDoor | null, lang: Lang = "fr") => {
    const nothing = (): void => undefined;
    const installer = {
      passage: door,
      mode: () => "menu",
      subscribe: () => nothing,
      install: nothing,
    };
    return renderToStaticMarkup(createElement(InstallEntry, { installer, lang } as never));
  };
  const door = (side: PassageSide, said: string[] = []): PassageDoor => ({
    ...{ side, browser: "safari" },
    open: (step) => said.push(step),
  });

  it("dans le navigateur, elle montre comment faire ; dans l'application, elle va chercher", () => {
    expect(entry(door("browser"))).toContain("Voir comment faire");
    expect(entry(door("app"))).toContain("Retrouver ma partie");
    expect(entry(door("app"), "en")).toContain("Find my game");
  });

  it("ailleurs que sur iPhone, l'entrée d'avant reste", () => {
    expect(entry(null)).not.toContain("passage-entry");
    expect(entry(null)).toContain("Installer");
  });

  it("les étapes suivent le navigateur du joueur", () => {
    const steps = (browser: "safari" | "chrome") =>
      renderToStaticMarkup(
        createElement(PassageInstall, {
          ...{ lang: "fr", browser, onClose: () => undefined, onType: () => undefined },
        }),
      );
    expect(steps("safari")).toContain("Ouvrir comme app web");
    expect(steps("chrome")).toContain("à droite de l’adresse");
    expect(steps("chrome").match(/<li/g)).toHaveLength(4);
  });
});
