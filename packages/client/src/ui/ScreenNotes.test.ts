import { createPlayer, nextOpening } from "@o27/core";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import { openSession } from "../game/tutorialRun";
import type { TutorialView } from "../game/useTutorial";
import { ScreenNotes } from "./ScreenNotes";

const t = (key: TextKey): string => translate("fr", key);
const tutorial: TutorialView = {
  session: openSession({ done: new Set(), skipped: new Set() }, 0),
  band: null,
  ring: null,
  skip: () => undefined,
  skipAll: null,
  gotIt: () => undefined,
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

describe("la colonne des repères, à gauche sous les compteurs", () => {
  it("rien à dire : pas de colonne, et rien d'annoncé", () => {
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
    expect(html).toMatch(
      new RegExp(`data-testid="badge-tuto"[^>]*>${fillText(t("tuto.taps"), step)}<`),
    );
    expect(html).toContain(`aria-label="${fillText(t("rail.tutoVoice"), step)}"`);
  });

  it("la prochaine ouverture : le repère des événements, sous les autres", () => {
    const upcoming = nextOpening(createPlayer(7, 0, 1000));
    expect(upcoming).not.toBeNull();
    const html = render({ upcoming, anoxia });
    expect(html).toContain(`aria-label="${t("rail.label")}"`);
    expect(html.indexOf('data-testid="rail-alerts"')).toBeLessThan(
      html.indexOf('data-testid="rail-events"'),
    );
  });
});
