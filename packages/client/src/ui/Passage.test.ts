import type * as React from "react";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en, enLink, enPassage, fr, frLink, frPassage } from "@o27/data";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import type { KeptDesk } from "../game/keptDesk";
import { mountLive } from "../game/liveHooks.fixture";
import type { EraseView, PassageDesk, PassageMove, PassageView } from "../game/passageDesk";
import type { PassageDoor } from "../game/passageDoor";
import type { PassageSide } from "../game/passageText";
import type { Lang } from "../game/text";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { propsOf, walk } from "./heldHooks.fixture";
import { InstallEntry } from "./InstallEntry";
import { PassageEntry } from "./PassageEntry";
import { PassageChoice, PassageErase } from "./PassageChoice";
import { PassageCode } from "./PassageCode";
import { PassageFrame } from "./PassageFrame";
import { PassageInstall } from "./PassageInstall";
import { PassageScreen } from "./PassageScreen";
import { PassageType } from "./PassageType";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
const bar = vi.hoisted(() => ({ tokens: [] as unknown[] }));
vi.mock("../game/browserBar", () => ({
  useBrowserBar: (token: unknown) => bar.tokens.push(token),
}));

let page = Object.assign(new EventTarget(), { hidden: false });
let network = Object.assign(new EventTarget(), { visualViewport: null });
let left: (() => void)[] = [];

beforeEach(() => {
  page = Object.assign(new EventTarget(), { hidden: false });
  network = Object.assign(new EventTarget(), { visualViewport: null });
  vi.stubGlobal("window", network);
  vi.stubGlobal("document", page);
});
afterEach(() => {
  for (const leave of left) leave();
  left = [];
  vi.useRealTimers();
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
  readonly waits?: PassageMove | null;
  readonly canReopen?: boolean;
  readonly answer?: () => unknown;
}

function treeOf({ type, props }: ReactElement<object>): unknown {
  const live = mountLive(type as (props: object) => unknown, props);
  const tree = live.tree();
  live.unmount();
  return tree;
}

function open(view: PassageView, more: More = {}) {
  let now = NOW;
  const { side = "app", lang = "fr", waits = null, canReopen = true } = more;
  const { answer = () => view } = more;
  const asked: string[] = [];
  let polls = 0;
  let waiting = waits;
  const note =
    (name: string) =>
    (...said: readonly unknown[]): void => {
      asked.push([name, ...said.filter((one) => one !== "cancel")].join(" "));
    };
  const desk = {
    ...{ view: () => view, waits: () => waiting, subscribe: () => () => undefined },
    ...Object.fromEntries(
      (["find", "play", "close", "pick", "unpick", "erase", "look", "give", "cancel"] as const).map(
        (name) => [name, note(name)],
      ),
    ),
    ...{ bringBack: note("bringBack"), retry: note("retry") },
    poll: () => {
      polls += 1;
      return Promise.resolve(answer());
    },
  } as unknown as PassageDesk;
  const props = { desk, words: { lang, side }, now: () => now, kept: kept(1, canReopen) };
  const html = renderToStaticMarkup(createElement(PassageScreen, props));
  const live = mountLive(PassageScreen, props);
  left.push(live.unmount);
  const shown = live.tree() as ReactElement<object>;
  const part = treeOf(shown);
  const inner =
    isValidElement(part) && typeof part.type === "function" && pressables(part).length === 0
      ? treeOf(part as ReactElement<object>)
      : part;
  const buttons = pressables(inner);
  const press = (id: string): void => {
    const found = buttons.find(({ props: { "data-testid": known } }) => known === id);
    if (found === undefined) throw new Error(`${id} absent`);
    found.props.onClick();
  };
  return {
    ...{ html, shown, asked, buttons, press },
    polls: () => polls,
    hold: (next: PassageMove | null) => {
      waiting = next;
      live.set(props);
    },
    later: (ms: number) => {
      now += ms;
      return renderToStaticMarkup(live.tree() as ReactElement);
    },
  };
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
      const { buttons } = open(view, { waits: "erase" });
      expect(buttons.length).toBeGreaterThan(1);
      expect(buttons.every(({ props }) => props.disabled === true)).toBe(true);
    }
  });
});

const TYPING: PassageView = { kind: "type", code: "12345674", refusal: null };
const SURE: PassageView = {
  ...{ kind: "confirm", code: "12345674", minutes: 2, by: { access: "a", refresh: "r" } },
};
const ERASE: PassageView = { kind: "erase", keep: "here", coming: COMING, here: HERE };
const BUTTON = /<button([^>]*)>(.*?)<\/button>/g;

const buttonsIn = (html: string): readonly { readonly id: string; readonly name: string }[] =>
  [...html.matchAll(BUTTON)].map(([, tag = "", name = ""]) => ({
    id: /data-testid="([^"]+)"/.exec(tag)?.[1] ?? "",
    name: name.replace(/<[^>]+>/g, ""),
  }));

describe("les autres écrans du passage", () => {
  it.each([
    [{ kind: "ask" }, "ask", "passage-find"],
    [{ kind: "expired" }, "ask", "passage-again"],
    [{ kind: "gone" }, "ask", "passage-back"],
    [{ kind: "ready", until: NOW }, "cancel", "passage-cancel"],
    [{ kind: "failed", closes: true, full: false }, "retry", "passage-retry"],
    [TYPING, "look", "passage-send"],
    [SURE, "give", "passage-yes"],
    [ERASE, "erase", "passage-erase-yes"],
    [CHOICE, "close", "passage-later"],
    [{ kind: "code", code: "12345678", until: NOW }, "close", "glyph-close"],
    [{ kind: "expired" }, "close", "glyph-close"],
    [{ kind: "failed", closes: true, full: false }, "close", "glyph-close"],
    [SURE, "close", "glyph-close"],
  ] as unknown as readonly (readonly [PassageView, PassageMove, string])[])(
    "pendant l'attente, le bouton touché le dit, et lui seul (%o, %s)",
    (view, waits, id) => {
      for (const lang of ["fr", "en"] as const) {
        const [calm, busy] = [open(view, { lang }).html, open(view, { lang, waits }).html];
        const [idle, held] = [buttonsIn(calm), buttonsIn(busy)];
        expect(calm).toContain('aria-busy="false"');
        expect(busy).toContain('aria-busy="true"');
        expect(calm).not.toContain('class="voice-only"');
        expect(busy.includes('class="voice-only"')).toBe(waits === "close");
        expect(idle.some(({ name }) => name.endsWith("…"))).toBe(false);
        const said = held.filter(({ name }) => name.endsWith("…"));
        expect(said.map((one) => one.id)).toEqual([id]);
        for (const { id: known, name } of said)
          expect(idle.find((one) => one.id === known)?.name).toBe(name.slice(0, -1));
      }
    },
  );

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
    ["fr", "vous la retrouvez", "Celle du navigateur est gardée", "Rouvrir ma partie d’avant"],
    ["en", "you are back in it", "The one in the browser is kept", "Open my previous game again"],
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

  const typingIn = (view: PassageView, lang: Lang = "fr") => {
    const { shown, asked } = open(view, { side: "browser", lang });
    const typing = mountLive(PassageType, shown.props as Parameters<typeof PassageType>[0]);
    const find = (type: string) =>
      walk(typing.tree()).find((node) => node.type === type)?.props as unknown as {
        readonly value: string;
        readonly onChange: (event: { readonly target: { readonly value: string } }) => void;
        readonly onSubmit: (event: { readonly preventDefault: () => void }) => void;
      };
    const type = (value: string): string => {
      find("input").onChange({ target: { value } });
      return find("input").value;
    };
    const enter = (value: string): void => {
      type(value);
      find("form").onSubmit({ preventDefault: () => undefined });
    };
    const html = () => renderToStaticMarkup(typing.tree() as ReactElement);
    return { asked, typing, type, enter, html };
  };

  it("corriger un chiffre au milieu ne réécrit pas le champ", () => {
    const { type } = typingIn({ kind: "type", code: "", refusal: null });
    for (const typed of ["47291", "4291836", "457291836"]) expect(type(typed)).toBe(typed);
  });

  it.each([
    ["fr", "Le code a huit chiffres\u00a0: ceux que l’application affiche."],
    ["en", "The code has eight digits: the ones the app shows."],
  ] as const)("le bouton éteint dit qu'il faut huit chiffres (%s)", (lang, said) => {
    const { type, html } = typingIn({ kind: "type", code: "", refusal: null }, lang);
    for (const [typed, isShort] of [
      ["", true],
      ["1234567", true],
      ["123456745", true],
      ["12345674", false],
    ] as const) {
      type(typed);
      expect(html().includes(said), typed).toBe(isShort);
      expect(/<button[^>]*passage-send[^>]*>/.exec(html())?.[0].includes("disabled"), typed).toBe(
        isShort,
      );
      if (isShort) expect(html().indexOf(said)).toBeGreaterThan(html().indexOf("passage-send"));
    }
  });

  it.each([
    ["fr", "", [[{ block: "nearest" }]]],
    ["en", "", [[{ block: "nearest" }]]],
    ["fr", "12345674", []],
  ] as const)(
    "clavier ouvert, la phrase du bouton éteint est amenée à la vue (%s, « %s »)",
    (lang, code, calls) => {
      const view = Object.assign(new EventTarget(), { height: 568, offsetTop: 0, scale: 1 });
      Object.assign(network, { innerHeight: 568, visualViewport: view });
      const scrollIntoView = vi.fn();
      const { shown } = open({ kind: "type", code, refusal: null }, { side: "browser", lang });
      const typing = mountLive(
        PassageType,
        shown.props as Parameters<typeof PassageType>[0],
        (tree) => {
          for (const { props } of walk(tree)) {
            const { ref, "data-testid": id } = props as {
              readonly ref?: { current: unknown };
              readonly "data-testid"?: string;
            };
            if (id === "passage-missing" && ref !== undefined) ref.current = { scrollIntoView };
          }
        },
      );
      left.push(typing.unmount);
      expect(scrollIntoView).not.toHaveBeenCalled();
      view.height = 308;
      view.dispatchEvent(new Event("resize"));
      typing.tree();
      expect(scrollIntoView.mock.calls).toEqual(calls);
      const css = readSheet("../ui/Passage.css");
      expect(declared(css, ".passage-form.is-lifted > .passage-soft", "scroll-margin-bottom")).toBe(
        "calc(var(--keyboard) + var(--space-2))",
      );
    },
  );

  it("après trop d'essais, le même code peut repartir", () => {
    const { enter, asked, html } = typingIn({ ...TYPING, refusal: "tooMany" });
    expect(html()).toContain("Trop d’essais");
    expect(html()).not.toContain('disabled=""');
    enter("12345674");
    expect(asked).toEqual(["look 12345674"]);
  });

  it("un code faux se dit sans rien envoyer ; un code juste part", () => {
    const { asked, typing, enter } = typingIn({ kind: "type", code: "", refusal: null });
    enter("1234 5678");
    expect(asked).toEqual([]);
    const wrong = renderToStaticMarkup(typing.tree() as ReactElement);
    expect(wrong).toContain("Ce code n’est affiché nulle part");
    expect(wrong).toContain('aria-invalid="true"');
    enter("1234 5674");
    expect(asked).toEqual(["look 12345674"]);
  });

  it("Échap ferme ce qui a une croix, et rien d'autre", () => {
    const pressed = (view: PassageView, over: object = {}) => {
      const { shown, asked } = open(view, { side: "browser" });
      const inner = treeOf(shown) as ReactElement<object>;
      const frame = [...walk(inner), inner].find(({ type }) => type === PassageFrame);
      const note = frame ?? (treeOf(inner) as typeof inner);
      const live = mountLive(PassageFrame, note.props as Parameters<typeof PassageFrame>[0]);
      page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape", ...over }));
      live.unmount();
      page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape", ...over }));
      return asked;
    };
    const failed = (closes: boolean): PassageView => ({ kind: "failed", closes, full: false });
    const code: PassageView = { kind: "code", code: "12345678", until: NOW };
    for (const view of [code, TYPING, SURE, { kind: "expired" } as const, failed(true)])
      expect(pressed(view), view.kind).toEqual(["close"]);
    for (const view of [CHOICE, ERASE, { kind: "ready", until: NOW } as const, failed(false)])
      expect(pressed(view), view.kind).toEqual([]);
    expect(pressed(code, { isComposing: true })).toEqual([]);
    expect(pressed(code, { key: "Enter" })).toEqual([]);
    expect(new Set(bar.tokens)).toEqual(new Set(["--night"]));
  });

  it("une copie refusée se dit, une copie réussie se dit puis s'efface", async () => {
    vi.useFakeTimers();
    const code = { kind: "code", code: "12345678", until: NOW } as const;
    const copying = async (navigator: object) => {
      vi.stubGlobal("navigator", navigator);
      const { shown } = open(code);
      const live = mountLive(PassageCode, shown.props as Parameters<typeof PassageCode>[0]);
      left.push(live.unmount);
      pressables(live.tree())
        .find(({ props }) => props["data-testid"] === "passage-copy")
        ?.props.onClick();
      await vi.advanceTimersByTimeAsync(0);
      return () => renderToStaticMarkup(live.tree() as ReactElement);
    };
    const written: string[] = [];
    const good = await copying({
      clipboard: { writeText: (text: string) => Promise.resolve(written.push(text)) },
    });
    expect(written).toEqual(["12345678"]);
    expect(good()).toContain("Code copié");
    expect(good()).toContain('data-icon="done"');
    expect(good()).toContain('class="voice-only"');
    await vi.advanceTimersByTimeAsync(2500);
    expect(good()).not.toContain("Code copié");
    const bad = await copying({});
    expect(bad()).toMatch(/role="alert"[^>]*>Votre appareil refuse la copie/);
    expect(bad()).toContain("1234\u00a05678");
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

  it.each(["fr", "en"] as const)("l'attente et la panne sont celles du démarrage (%s)", (lang) => {
    const shown = (view: PassageView) => open(view, { lang }).html;
    const texts = lang === "fr" ? fr : en;
    expect(shown({ kind: "loading" })).toContain('data-testid="boot-wait"');
    const failed = shown({ kind: "failed", closes: true, full: false });
    expect(failed).toContain(texts["late.title"]);
    expect(failed).toContain(texts["late.text"]);
    for (const passage of [frPassage, enPassage])
      expect(Object.values(passage)).not.toContain(texts["late.title"]);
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

describe("l'écran redemande où en est le passage (F-04, F-05)", () => {
  const CODE: PassageView = { kind: "code", code: "12345678", until: NOW + 9 * 60_000 };
  const READY: PassageView = { kind: "ready", until: NOW + 9 * 60_000 };
  const lost = {
    fr: "Cet écran redemande tout seul",
    en: "This screen keeps asking on its own",
  };
  const seconds = (count: number) => vi.advanceTimersByTimeAsync(count * 1000);

  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("tout de suite, puis toutes les quatre secondes ; ni pendant un geste, ni ailleurs", async () => {
    const { polls, hold } = open(CODE);
    expect(polls()).toBe(1);
    await seconds(4);
    expect(polls()).toBe(2);
    hold("cancel");
    await seconds(60);
    expect(polls()).toBe(2);
    hold(null);
    expect(polls()).toBe(3);
    for (const view of [CHOICE, { kind: "gone" } as const]) expect(open(view).polls()).toBe(0);
  });

  it("la page cachée ne demande rien ; revenue, elle redemande", async () => {
    const { polls } = open(READY);
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    await seconds(60);
    expect(polls()).toBe(1);
    page.hidden = false;
    page.dispatchEvent(new Event("visibilitychange"));
    expect(polls()).toBe(2);
  });

  it("en panne, il espace jusqu'à une minute, et redemande dès que le réseau revient", async () => {
    const { polls } = open(CODE, { answer: () => null });
    const seen: number[] = [];
    for (const wait of [8, 16, 32, 60, 60]) {
      await seconds(wait - 1);
      seen.push(polls());
      await seconds(1);
      seen.push(polls());
    }
    expect(seen).toEqual([1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
    network.dispatchEvent(new Event("online"));
    expect(polls()).toBe(7);
  });

  it.each([
    ["fr", CODE],
    ["en", CODE],
    ["fr", READY],
    ["en", READY],
  ] as const)(
    "panne (%s, %o) : l'écran le dit sans promettre de minutes, puis revient",
    async (lang, view) => {
      let answer: unknown = null;
      const { html, later } = open(view, { lang, side: "browser", answer: () => answer });
      expect(html).not.toContain(lost[lang]);
      expect(html).toContain("9\u00a0min");
      await seconds(0);
      expect(later(0)).toContain(lost[lang]);
      expect(later(0)).not.toContain("\u00a0min");
      expect(later(0)).toContain(view.kind === "code" ? "1234\u00a05678" : "passage-cancel");
      answer = view;
      await seconds(8);
      expect(later(60_000)).not.toContain(lost[lang]);
      expect(later(0)).toContain("8\u00a0min");
    },
  );

  it("chaque réponse avance les minutes", async () => {
    const { later } = open(CODE);
    await seconds(4);
    expect(later(3 * 60_000)).toContain("6\u00a0min");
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
    open: (step) => {
      said.push(step);
      return Promise.resolve("open");
    },
  });

  it("dans le navigateur, elle montre comment faire ; dans l'application, elle va chercher", () => {
    expect(entry(door("browser"))).toContain("Voir comment faire");
    expect(entry(door("app"))).toContain("Retrouver ma partie");
    expect(entry(door("app"), "en")).toContain("Find my game");
  });

  it.each([
    ["app", "passage-act", "Retrouver ma partie", "find"],
    ["app", "passage-type-open", "Taper le code", "type"],
    ["browser", "passage-type-open", "Taper le code", "type"],
    ["install", "passage-install-type", "Taper le code", "type"],
  ] as const)(
    "%s, %s : l'attente se voit, puis la panne et l'appareil plein",
    async (at, id, name, step) => {
      let answer: (outcome: "open" | "failed" | "full") => void = () => undefined;
      const said: string[] = [];
      const held: PassageDoor = {
        ...{ side: at === "app" ? "app" : "browser", browser: "safari" },
        open: (asked) => {
          said.push(asked);
          return new Promise((resolve) => (answer = resolve));
        },
      };
      const props = { lang: "fr" as const, door: held, onHow: () => undefined };
      const live = mountLive<typeof props>(at === "install" ? PassageInstall : PassageEntry, props);
      const press = () =>
        pressables(live.tree()).find(({ props: { "data-testid": known } }) => known === id)?.props;
      const html = () => renderToStaticMarkup(live.tree() as ReactElement);
      press()?.onClick();
      expect(said).toEqual([step]);
      expect(html()).toContain(`${name}…`);
      expect(html().match(/…/g)).toHaveLength(1);
      expect(pressables(live.tree()).every(({ props: { disabled } }) => disabled === true)).toBe(
        true,
      );
      for (const [outcome, told] of [
        ["failed", "Vérifiez la connexion"],
        ["full", "place"],
      ] as const) {
        answer(outcome);
        await new Promise((done) => setTimeout(done, 0));
        expect(html()).toMatch(new RegExp(`role="alert"[^>]*>[^<]*${told}`));
        expect(html()).not.toContain("…");
        press()?.onClick();
        expect(html()).not.toContain('role="alert"');
      }
      answer("open");
      await new Promise((done) => setTimeout(done, 0));
      expect(html()).toContain(`${name}…`);
    },
  );

  it("ailleurs que sur iPhone, l'entrée d'avant reste", () => {
    expect(entry(null)).not.toContain("passage-entry");
    expect(entry(null)).toContain("Installer");
  });

  it("les étapes suivent le navigateur du joueur", () => {
    const steps = (browser: PassageDoor["browser"]) =>
      renderToStaticMarkup(
        createElement(PassageInstall, {
          ...{ lang: "fr", door: { ...door("browser"), browser } },
        }),
      );
    expect(steps("safari")).toContain("Ouvrir comme app web");
    expect(steps("chrome")).toContain("à droite de l’adresse");
    expect(steps("chrome").match(/<li/g)).toHaveLength(4);
    expect(steps("other")).toContain("Ouvrez origins27.com dans Safari.");
    expect(steps("other")).toContain("Ouvrir comme app web");
    expect(steps("safari")).not.toContain("dans Safari");
  });
});

describe("le retour du téléphone pendant le passage", () => {
  const words = { lang: "fr", side: "app" } as const;
  const erase: EraseView = { kind: "erase", keep: "here", coming: COMING, here: HERE };
  const backOn = (part: { readonly tree: () => unknown }) => {
    const device = phone([], true, startBackKey);
    device.touch();
    const frame = propsOf(part.tree(), PassageFrame);
    if (frame === null) throw new Error("cadre absent");
    left.push(mountLive(PassageFrame, frame).unmount);
    device.back();
    return device;
  };

  it("au passage, le retour vaut « Plus tard » devant le choix, et ne garde rien devant l'effacement (ADR 0269)", () => {
    const [onKeep, onLater, onBack, onErase] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    backOn(mountLive(PassageChoice, { words, games: erase, waits: null, onKeep, onLater }));
    expect([onLater.mock.calls.length, onKeep.mock.calls.length]).toEqual([1, 0]);
    backOn(mountLive(PassageErase, { words, view: erase, waits: null, onBack, onErase }));
    expect([onBack.mock.calls.length, onErase.mock.calls.length]).toEqual([1, 0]);
  });

  it("pendant l'envoi, le retour n'annule ni n'efface : il prévient (ADR 0269)", () => {
    const [onBack, onErase] = [vi.fn(), vi.fn()];
    const sending = { words, view: erase, waits: "erase", onBack, onErase } as const;
    const device = backOn(mountLive(PassageErase, sending));
    expect([onBack.mock.calls.length, onErase.mock.calls.length]).toEqual([0, 0]);
    expect(device.key.isLast()).toBe(true);
  });
});
