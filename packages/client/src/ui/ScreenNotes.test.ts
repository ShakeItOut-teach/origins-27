import { createPlayer, nextOpening } from "@o27/core";
import { TUTORIALS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fillText, translate } from "../game/text";
import { openSession } from "../game/tutorialRun";
import type { TutorialView } from "../game/useTutorial";
import { alertLeft } from "../game/alertLeft";
import { InfoRail } from "./InfoRail";
import { ScreenNotes } from "./ScreenNotes";
import { TutorialBand } from "./TutorialLayer";
import { propsOf } from "./heldHooks.fixture";

const t = (key: TextKey): string => translate("fr", key);
const tutorial: TutorialView = {
  session: openSession({ done: new Set(), skipped: new Set() }, 0),
  band: null,
  ring: null,
  skip: () => undefined,
  skipAll: null,
  refuseAll: () => undefined,
  gotIt: () => undefined,
  learned: () => undefined,
  left: () => undefined,
  start: () => undefined,
  helpOpened: () => undefined,
  reward: null,
};
type Props = Parameters<typeof ScreenNotes>[0];
const base: Props = {
  t,
  lang: "fr",
  state: createPlayer(3, 0, 0),
  upcoming: null,
  crisis: null,
  anoxia: null,
  threat: null,
  tutorial,
  onCalendar: () => undefined,
  onCrisis: () => undefined,
  onEvents: () => undefined,
};
const anoxia = {
  id: "e:0:0:0",
  kind: "anoxia" as const,
  x: 0,
  y: 0,
  zone: 0,
  radius: 1,
  startsAt: 0,
  endsAt: 600_000,
  roll: 0,
};
const render = (over: Partial<Props>): string =>
  renderToStaticMarkup(createElement(ScreenNotes, { ...base, ...over }));

describe("les repères, dans la barre du haut", () => {
  it("rien à dire : aucun repère, et rien d'annoncé", () => {
    const html = render({});
    expect(html).not.toContain("rail-");
    expect(html).toMatch(/data-testid="alerts-voice"><\/div>/);
  });

  it("une zone anoxique : le repère des alertes dit leur nombre, à l'œil et à voix haute", () => {
    const html = render({ anoxia });
    expect(html).toContain('data-testid="rail-alerts"');
    expect(html).toContain(`aria-label="${fillText(t("rail.alertsVoice"), { n: 1 })}"`);
    expect(html).toMatch(/data-testid="badge-alerts"[^>]*>1</);
    // Fermé tant qu'on ne le touche pas : la ligne de l'alerte n'est pas à l'écran…
    expect(html).not.toContain('data-testid="anoxia-strip"');
    // … mais l'alerte est annoncée au lecteur d'écran.
    expect(html).toMatch(new RegExp(`alerts-voice"><p>${t("state.anoxic")}</p>`));
  });

  it("une crise finie n'est plus une alerte", () => {
    const html = render({
      crisis: { kind: "anoxia", phase: "done", startsAt: 0, endsAt: 0, adapted: false, percent: 0 },
    });
    expect(html).not.toContain("rail-alerts");
  });

  it("un tuto en cours : son repère porte l'étape, et la dit à voix haute", () => {
    const html = render({
      tutorial: { ...tutorial, band: { id: "Build", chapter: 1, done: 1, total: 3, taps: null } },
    });
    expect(html).toContain('data-testid="rail-tuto"');
    const step = { n: 2, m: 3 };
    expect(fillText(t("rail.tutoCount"), step)).toBe("2/3");
    const count = /data-testid="count-tuto"[^>]*>([^<]*)</.exec(html)?.[1];
    expect(count).toBe(fillText(t("rail.tutoCount"), step));
    expect(html).not.toContain('data-testid="badge-tuto"');
    expect(html).toContain(`aria-label="${fillText(t("rail.tutoVoice"), step)}"`);
  });

  it("aucun tuto n'a dix étapes : son compte tient en trois signes", () => {
    for (const { id, steps } of TUTORIALS) expect(steps.length, id).toBeLessThan(10);
  });

  it("le drapeau du tuto passe avant les autres : ils ne bougent pas quand il change (ADR 0177)", () => {
    const band = { id: "Build", chapter: 1, done: 1, total: 3, taps: null } as const;
    const rails = [
      ...render({ anoxia, tutorial: { ...tutorial, band } }).matchAll(/data-testid="(rail-\w+)"/g),
    ].map(([, id]) => id);
    expect(rails).toEqual(["rail-tuto", "rail-alerts"]);
  });

  it("l'objectif du tuto se dit, repère ouvert ou non", () => {
    const zone = (html: string): string | undefined =>
      /<div class="screen-notes-voice" role="status"[^>]*>(.*?)<\/div>/.exec(html)?.[1];
    expect(zone(render({}))).toBe("");
    const band = { id: "Build", chapter: 1, done: 1, total: 3, taps: null } as const;
    const html = render({ tutorial: { ...tutorial, band } });
    expect(html).not.toContain('data-testid="tuto-band"');
    expect(zone(html)).toBe(t("tuto.Build.goal"));
    const open = renderToStaticMarkup(
      createElement(TutorialBand, { t, band, onSkip: () => undefined, onSkipAll: null }),
    );
    expect(open).toContain(t("tuto.Build.goal"));
    expect(open).not.toContain("aria-live");
  });

  it("la prochaine ouverture : le repère des événements, sous les autres", () => {
    const upcoming = nextOpening(createPlayer(7, 0, 1000));
    expect(upcoming).not.toBeNull();
    const html = render({ upcoming, anoxia, state: { ...base.state, tier: 6 } });
    expect(html).toContain(`aria-label="${t("rail.label")}"`);
    expect(html.indexOf('data-testid="rail-alerts"')).toBeLessThan(
      html.indexOf('data-testid="rail-events"'),
    );
  });
});

describe("un repère mène à une page, et se referme (ADR 0172)", () => {
  type Opens = ReactElement<{ readonly props: Props }>;

  it.each(["onCalendar", "onEvents"] as const)("%s ferme la bulle, puis ouvre la page", (open) => {
    const done: string[] = [];
    const tree = ScreenNotes({
      ...base,
      state: { ...base.state, tier: 12 },
      [open]: () => done.push("page"),
    });
    const events = propsOf(tree, InfoRail)?.items.find((item) => item.id === "events");
    const body = events?.body(() => done.push("fermé")) as Opens;
    body.props.props[open]();
    expect(done).toEqual(["fermé", "page"]);
  });
});

describe("le temps d'une alerte en icône et en chiffre (G-60)", () => {
  it("ce qui finit : le chronomètre et le compte à rebours ; la phrase à voix haute", () => {
    const left = alertLeft("anoxia", { ...base, now: base.state.now, anoxia });
    expect(left?.icon).toBe("time");
    expect(left?.label).toBe(`Fin dans ${left?.text ?? ""}`);
    expect(left?.text).toMatch(/^([\d\s\u00A0\u202F]|min|h|j|s)+$/u);
  });

  it("ce qui arrive : l'approche ; la frappe du Léviathan : l'attaque", () => {
    const warning = {
      kind: "anoxia",
      phase: "warning",
      startsAt: 600_000,
      endsAt: 900_000,
    } as const;
    const crisis = { ...warning, adapted: false, percent: 0 };
    const input = { ...base, now: base.state.now };
    expect(alertLeft("crisis", { ...input, crisis })?.icon).toBe("approach");
    expect(alertLeft("crisis", { ...input, crisis: { ...crisis, phase: "on" } })?.icon).toBe(
      "time",
    );
    expect(alertLeft("leviathan", input)).toBeNull();
  });
});
