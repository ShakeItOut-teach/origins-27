import type { NameJudgeRequest, ReportedName, ReportedNames } from "@o27/data/name-reports";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { REPORTED } from "../game/guard.fixture";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import type { NameOutcome } from "../game/reportedNames";
import type { Lang } from "../game/text";
import { propsOf, walk } from "./heldHooks.fixture";
import { NameChoice, NamesPanel } from "./NamesPanel";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const [ONE] = REPORTED.names;
if (ONE === undefined) throw new Error("un nom attendu");
const one = (more: Partial<ReportedName>): ReportedNames => ({ names: [{ ...ONE, ...more }] });
const html = (view: ReportedNames, lang: Lang = "fr"): string =>
  renderToStaticMarkup(
    createElement(NamesPanel, {
      ...{ view, lang, onDecide: () => Promise.resolve("done" as const), onRetry: again },
    }),
  );

const again = () => Promise.resolve(true);
function desk(outcome: NameOutcome, view: ReportedNames = REPORTED) {
  const asked: NameJudgeRequest[] = [];
  const onDecide = (request: NameJudgeRequest) => {
    asked.push(request);
    return Promise.resolve(outcome);
  };
  const panel = mountLive(NamesPanel, { view, lang: "fr" as const, onDecide, onRetry: again });
  const choice = () => {
    const props = propsOf(panel.tree(), NameChoice);
    if (props === null) throw new Error("choix absent");
    return props;
  };
  const said = (testId: string): unknown =>
    walk(panel.tree()).find(
      ({ props }) => (props as { "data-testid"?: string })["data-testid"] === testId,
    )?.props;
  return { asked, choice, said, panel };
}

describe("l'écran des noms signalés, pour un gardien", () => {
  it("dit le nom, l'espèce, les deux noms d'avant, combien l'ont signalé et depuis quand", () => {
    const shown = html(REPORTED);
    expect(shown).toMatch(/<h3[^>]*>Vilain<\/h3>/);
    expect(shown).toContain("Lycozoon abyssalis");
    expect(shown).toContain("Signalé par 3 joueurs depuis le 27 déc.");
    expect(shown).toContain("Avant\u00A0: Velum, Nacre");
    expect(shown).not.toContain("names-now");
    expect(html(one({ reports: 1 }))).toContain("Signalé par 1 joueur depuis");
    expect(html(one({ former: [] }))).not.toContain("Avant");
  });

  it("dit quand le joueur ne porte plus ce nom", () => {
    expect(html(one({ now: "Mirtal" }))).toContain("Porte maintenant «\u00A0Mirtal\u00A0»");
    expect(html(one({ now: null }))).toContain("Ne porte plus aucun nom choisi");
  });

  it("son propre nom n'a pas de bouton : un autre gardien décidera", () => {
    expect(html(one({ own: true }))).not.toContain("<button");
    expect(html(one({ own: true }))).toContain("un autre gardien décidera");
  });

  it("la liste pas lue : « Réessayer » dit qu'il attend, puis le focus va à la liste", async () => {
    let answer: (isRead: boolean) => void = () => undefined;
    const onRetry = vi.fn(() => new Promise<boolean>((done) => (answer = done)));
    const focus = vi.fn();
    const live = mountLive(
      NamesPanel,
      { view: "failed", lang: "fr", onDecide: () => Promise.resolve("done"), onRetry },
      (tree) => {
        const { ref } = (tree as ReactElement<{ ref: { current: unknown } }>).props;
        ref.current = { focus };
      },
    );
    const inside = walk(live.tree()).find(({ props }) => "onRetry" in (props as object)) as
      ReactElement<never> | undefined;
    const unread = mountLive(inside?.type as (all: never) => unknown, inside?.props as never);
    const shown = (): string => renderToStaticMarkup(unread.tree() as ReactElement);
    const press = (): void => {
      const button = walk(unread.tree()).find(({ type }) => type === "button") as
        ReactElement<{ onClick: () => void }> | undefined;
      button?.props.onClick();
    };
    for (const isRead of [false, true]) {
      expect(shown()).toContain(">Réessayer</button>");
      press();
      expect(shown()).toMatch(/aria-disabled="true"[^>]*>Réessayer…</);
      press();
      expect(focus).not.toHaveBeenCalled();
      answer(isRead);
      await answersIn();
    }
    expect(onRetry).toHaveBeenCalledTimes(2);
    expect(focus).toHaveBeenCalledOnce();
  });

  it("vide, il le dit", () => {
    expect(html({ names: [] })).toContain("Aucun nom à regarder.");
  });

  it("aucun trou resté tel quel, dans les deux langues", () => {
    for (const lang of ["fr", "en"] as const) expect(html(REPORTED, lang)).not.toMatch(/\{\w+\}/);
    expect(html(REPORTED, "en")).toContain("Reported by 3 players since 27 Dec");
  });

  function choosing(attach?: (tree: unknown) => void) {
    const calls: string[] = [];
    const live = mountLive(
      NameChoice,
      {
        ...{ name: "Vilain", lang: "fr" as const, isBusy: false, isSending: false },
        onKeep: () => calls.push("keep"),
        onWithdraw: () => calls.push("withdraw"),
      },
      attach,
    );
    const press = (testId: string): void => {
      const button = walk(live.tree()).find(
        ({ props }) => (props as { "data-testid"?: string })["data-testid"] === testId,
      ) as ReactElement<{ onClick: () => void }> | undefined;
      if (button === undefined) throw new Error(`${testId} absent`);
      button.props.onClick();
      live.tree();
    };
    const seen = (): string => renderToStaticMarkup(live.tree() as ReactElement);
    return { calls, press, seen };
  }

  it.each([
    ["keep", "Garder «\u00A0Vilain\u00A0»\u00A0?"],
    ["withdraw", "Retirer «\u00A0Vilain\u00A0» partout\u00A0?"],
  ])("Garder et Retirer demandent d'abord : %s", (what, question) => {
    const { calls, press, seen } = choosing();
    press(`names-${what}`);
    expect(calls).toEqual([]);
    expect(seen()).toContain(question);
    press("names-back");
    expect(seen()).not.toContain(question);
    press(`names-${what}`);
    press("names-confirm");
    expect(calls).toEqual([what]);
  });

  it.each(["names-keep", "names-withdraw"])(
    "la question prend le focus, et « Annuler » le rend à %s (F-11)",
    (opener) => {
      const focused: string[] = [];
      const { press } = choosing((tree) => {
        for (const { props } of walk(tree) as ReactElement<Record<string, unknown>>[]) {
          const ref = props.ref as { current: unknown } | undefined;
          if (ref !== undefined)
            ref.current = { focus: () => focused.push(String(props["data-testid"])) };
        }
      });
      press(opener);
      press("names-back");
      expect(focused).toEqual(["names-question", opener]);
    },
  );

  it("la confirmation du retrait est un bouton danger (G-10), jamais celle de garder", () => {
    const kinds = (what: string) => {
      const { press, seen } = choosing();
      press(what);
      return [...seen().matchAll(/<button[^>]*class="([^"]*)"/g)].map(([, kind]) => kind);
    };
    const quiet = "button button-small button-quiet";
    expect(kinds("names-withdraw")).toEqual(["button button-small button-danger", quiet]);
    expect(kinds("names-keep")).toEqual([quiet, quiet]);
  });

  it("chaque bouton dit au serveur le signalement visé", async () => {
    const t = desk("done");
    t.choice().onKeep();
    await answersIn();
    t.choice().onWithdraw();
    await answersIn();
    expect(t.asked).toEqual([{ garder: 7 }, { retirer: 7 }]);
    expect(t.said("names-told")).toMatchObject({ children: null });
  });

  it("pendant la décision, le bouton touché dit qu'il attend, et rien ne repart", async () => {
    const [more] = one({ id: 8, name: "Autre" }).names;
    if (more === undefined) throw new Error("un nom attendu");
    const t = desk("done", { names: [...REPORTED.names, more] });
    const rows = () =>
      walk(t.panel.tree())
        .filter(({ type }) => type === NameChoice)
        .map(({ props }) => props as ComponentProps<typeof NameChoice>);
    const first = mountLive(NameChoice, t.choice());
    const press = (testId: string): void => {
      const button = walk(first.tree()).find(
        ({ props }) => (props as { "data-testid"?: string })["data-testid"] === testId,
      ) as ReactElement<{ onClick: () => void }> | undefined;
      button?.props.onClick();
    };
    for (const [what, word] of [
      ["names-keep", "Garder ce nom…"],
      ["names-withdraw", "Retirer ce nom…"],
    ] as const) {
      const before = t.asked.length;
      press(what);
      press("names-confirm");
      const [mine, other] = rows();
      if (mine === undefined || other === undefined) throw new Error("deux noms attendus");
      first.set(mine);
      const shown = renderToStaticMarkup(first.tree() as ReactElement);
      expect(shown).toMatch(new RegExp(`<button[^>]*aria-disabled="true"[^>]*>${word}<`));
      expect(shown).toMatch(/<button[^>]*disabled=""[^>]*>Annuler</);
      expect(shown).not.toMatch(new RegExp(`<button[^>]* disabled=""[^>]*>${word}<`));
      const next = renderToStaticMarkup(createElement(NameChoice, other));
      expect(next.match(/ disabled=""/g)).toHaveLength(2);
      expect(next).not.toContain("…");
      press("names-confirm");
      other.onKeep();
      expect(t.asked).toHaveLength(before + 1);
      await answersIn();
      first.set(t.choice());
      press("names-back");
    }
  });

  it("une panne se dit sur le nom touché, et les boutons reviennent", async () => {
    const t = desk("failed");
    t.choice().onKeep();
    expect(t.choice().isBusy).toBe(true);
    await answersIn();
    expect(t.said("names-failed")).toMatchObject({
      children: "Pas de réponse du serveur. Réessayez.",
    });
    expect(t.choice().isBusy).toBe(false);
  });

  it("trop de demandes se dit sur le nom touché", async () => {
    const t = desk("tooMany");
    t.choice().onKeep();
    await answersIn();
    expect(t.said("names-failed")).toMatchObject({
      children: "Trop de demandes. Réessayez dans quelques minutes.",
    });
    expect(t.said("names-told")).toMatchObject({ children: null });
  });

  it.each([
    ["kept", "«\u00A0Vilain\u00A0» avait déjà été gardé."],
    ["withdrawn", "«\u00A0Vilain\u00A0» avait déjà été retiré."],
    ["gone", "«\u00A0Vilain\u00A0» n’est plus à regarder."],
  ] as const)("déjà réglé, %s : dit en tête de la liste", async (outcome, text) => {
    const t = desk(outcome);
    t.choice().onWithdraw();
    await answersIn();
    expect(t.said("names-told")).toMatchObject({ children: text });
  });
});
