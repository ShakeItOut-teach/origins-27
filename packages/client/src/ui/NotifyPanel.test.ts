import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Community } from "../game/community";
import { guardScreenText } from "../game/guardText";
import type { GuardKey } from "../game/guardText";
import { translate } from "../game/text";
import { NOTIFY } from "@o27/data";
import { NotifyEntry, NotifyPanel, NotifyRows } from "./NotifyPanel";
import { NotifyStatsList } from "./NotifyStats";

const community = {} as Community;
const noop = (): void => undefined;

describe("l'entrée « Notifications » de « Ma partie »", () => {
  it("se montre dès qu'une sorte est ouverte et que l'appareil sait recevoir", () => {
    const html = renderToStaticMarkup(
      createElement(NotifyEntry, { lang: "fr", tier: 1, community, onOpen: noop, support: "ok" }),
    );
    expect(html).toContain('data-testid="menu-notify"');
    expect(html).toContain("Notifications");
  });

  it("ne se montre pas sans sorte, sans serveur ou sur un appareil qui ne sait pas", () => {
    const cases = [
      { tier: -1, community, support: "ok" as const },
      { tier: 5, community: null, support: "ok" as const },
      { tier: 5, community, support: "none" as const },
    ];
    for (const props of cases) {
      expect(
        renderToStaticMarkup(createElement(NotifyEntry, { lang: "fr", onOpen: noop, ...props })),
      ).toBe("");
    }
  });

  it("hors d'un navigateur, l'appareil ne sait rien faire, et la fiche fermée ne monte rien", () => {
    const html = renderToStaticMarkup(
      createElement(NotifyPanel, { shown: false, lang: "fr", tier: 5, community }),
    );
    expect(html).toBe("");
  });
});

describe("les lignes de la fiche", () => {
  const rows = (props: Partial<Parameters<typeof NotifyRows>[0]>) =>
    renderToStaticMarkup(
      createElement(NotifyRows, {
        lang: "fr",
        kinds: ["attack", "build"],
        support: "ok",
        chosen: ["build"],
        busy: false,
        outcome: null,
        onToggle: noop,
        ...props,
      }),
    );

  it("une ligne par sorte ouverte, allumée ou éteinte, au nom fixe", () => {
    const html = rows({});
    expect(html).toContain(translate("fr", "notify.kind.attack"));
    expect(html).toContain(translate("fr", "notify.kind.build"));
    expect(html).not.toContain("bouclier");
    expect(html).toMatch(/aria-pressed="false"[^>]*data-testid="notify-attack"/);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="notify-build"/);
    expect(html).toContain('aria-labelledby="notify-build-label"');
    expect(html).not.toContain("disabled");
    expect(html).not.toContain('role="alert"');
  });

  it("attend tant que le choix de l'appareil n'est pas lu", () => {
    expect(rows({ chosen: null })).toContain("disabled");
  });

  it("une lecture en panne : la panne seulement, jamais un « tout éteint » faux", () => {
    const html = rows({ chosen: null, outcome: "failed" });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Réessayez");
    expect(html).not.toContain("aria-pressed");
  });

  it("le délai du bouclier vient de NOTIFY, jamais écrit en dur", () => {
    const html = rows({ kinds: ["shield"] });
    expect(html).toContain(`${String(NOTIFY.shieldLeadMinutes)} min`);
    expect(html).not.toContain("{minutes}");
  });

  it("dit un refus du navigateur, et le chemin pour le lever", () => {
    const html = rows({ outcome: "denied" });
    expect(html).toContain('role="alert"');
    expect(html).toContain("réglages");
  });

  it("sur un iPhone, seulement le chemin pour installer le jeu", () => {
    const html = rows({ support: "install" });
    expect(html).toContain('data-testid="notify-ios"');
    expect(html).not.toContain("aria-pressed");
  });

  it("en anglais aussi", () => {
    expect(rows({ lang: "en" })).toContain(translate("en", "notify.kind.attack"));
  });
});

describe("la mesure sur l'écran du gardien", () => {
  const t = (key: GuardKey): string => guardScreenText("fr", key);

  it("une ligne par sorte, sans « {…} » resté tel quel", () => {
    const html = renderToStaticMarkup(
      createElement(NotifyStatsList, {
        t,
        notifications: [
          {
            kind: "shield",
            subscribers: 4,
            sent: 5,
            visits: 2,
            subscribed: 3,
            unsubscribed: 1,
            lost: 0,
            late: 7,
          },
        ],
      }),
    );
    expect(html).toContain('data-testid="stats-notify"');
    expect(html).toContain("<strong>4</strong>");
    expect(html).toContain("Envoyées : 5");
    expect(html).toContain("jetées en retard : 7");
    expect(html).toContain(`${String(NOTIFY.shieldLeadMinutes)} min`);
    expect(html).not.toMatch(/\{\w+\}/);
  });

  it("rien si le serveur ne l'a pas dite", () => {
    expect(renderToStaticMarkup(createElement(NotifyStatsList, { t, notifications: null }))).toBe(
      "",
    );
  });
});
