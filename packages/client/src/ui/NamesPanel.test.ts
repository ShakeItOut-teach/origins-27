import type { NameJudgeRequest, ReportedName, ReportedNames } from "@o27/data/name-reports";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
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
    createElement(NamesPanel, { view, lang, onDecide: () => Promise.resolve("done" as const) }),
  );

function desk(outcome: NameOutcome) {
  const asked: NameJudgeRequest[] = [];
  const onDecide = (request: NameJudgeRequest) => {
    asked.push(request);
    return Promise.resolve(outcome);
  };
  const panel = mountLive(NamesPanel, { view: REPORTED, lang: "fr" as const, onDecide });
  const choice = () => {
    const props = propsOf(panel.tree(), NameChoice);
    if (props === null) throw new Error("choix absent");
    return props;
  };
  const said = (testId: string): unknown =>
    walk(panel.tree()).find(
      ({ props }) => (props as { "data-testid"?: string })["data-testid"] === testId,
    )?.props;
  return { asked, choice, said };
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

  it("vide, il le dit", () => {
    expect(html({ names: [] })).toContain("Aucun nom à regarder.");
  });

  it("aucun trou resté tel quel, dans les deux langues", () => {
    for (const lang of ["fr", "en"] as const) expect(html(REPORTED, lang)).not.toMatch(/\{\w+\}/);
    expect(html(REPORTED, "en")).toContain("Reported by 3 players since 27 Dec");
  });

  it("« Garder » part tout de suite, « Retirer » demande d'abord", () => {
    const calls: string[] = [];
    const live = mountLive(NameChoice, {
      ...{ name: "Vilain", lang: "fr" as const, isBusy: false },
      onKeep: () => calls.push("keep"),
      onWithdraw: () => calls.push("withdraw"),
    });
    const press = (testId: string): void => {
      const button = walk(live.tree()).find(
        ({ props }) => (props as { "data-testid"?: string })["data-testid"] === testId,
      ) as ReactElement<{ onClick: () => void }> | undefined;
      if (button === undefined) throw new Error(`${testId} absent`);
      button.props.onClick();
    };
    press("names-keep");
    press("names-withdraw");
    expect(calls).toEqual(["keep"]);
    expect(renderToStaticMarkup(live.tree() as ReactElement)).toContain(
      "Retirer «\u00A0Vilain\u00A0» partout\u00A0?",
    );
    press("names-back");
    press("names-withdraw");
    press("names-confirm");
    expect(calls).toEqual(["keep", "withdraw"]);
  });

  it("la confirmation du retrait est un bouton danger (G-10)", () => {
    const live = mountLive(NameChoice, {
      ...{ name: "Vilain", lang: "fr" as const, isBusy: false },
      ...{ onKeep: () => undefined, onWithdraw: () => undefined },
    });
    const kinds = () =>
      [
        ...renderToStaticMarkup(live.tree() as ReactElement).matchAll(
          /<button[^>]*class="([^"]*)"/g,
        ),
      ].map(([, kind]) => kind);
    const opener = walk(live.tree()).find(
      ({ props }) => (props as { "data-testid"?: string })["data-testid"] === "names-withdraw",
    ) as ReactElement<{ onClick: () => void }> | undefined;
    opener?.props.onClick();
    expect(kinds()).toEqual([
      "button button-small button-danger",
      "button button-small button-quiet",
    ]);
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
