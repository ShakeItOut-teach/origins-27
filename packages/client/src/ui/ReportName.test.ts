import { humansBySlot, withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { elementTier } from "@o27/data";
import type { NameRequest } from "@o27/data";
import { NAME_REPORTS } from "@o27/data/name-reports";
import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { humanCard } from "../game/human.fixture";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { forgetHiddenNames, hideName, unnamed } from "../game/nameVeil";
import { allied } from "../game/neighbours.fixture";
import { NameReports } from "../game/reportDesk";
import type { ReportDesk } from "../game/reportDesk";
import { declared } from "../game/sheetRules";
import type { Lang } from "../game/text";
import { walk } from "./heldHooks.fixture";
import { ReportName } from "./ReportName";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./ReportName.css", import.meta.url), "utf8");
const TIER = elementTier("friends");
const SPECIES = "Lycozoon abyssalis";
const LIMIT = `Au plus ${String(NAME_REPORTS.perWindow)} noms en ${String(NAME_REPORTS.windowHours)} heures.`;
const NAMED: HumanCard = { ...humanCard(12), name: "Vilain", species: SPECIES };
const held = NameReports as unknown as { _currentValue: ReportDesk | null };

type Answer = object | Error | number;

function stage(
  answer: Answer,
  card: HumanCard = NAMED,
  more: { tier?: number; lang?: Lang; isAway?: boolean } = {},
) {
  let state: PlayerState = {
    ...withCrowd(allied(), { cards: [card] }),
    tier: more.tier ?? TIER,
  };
  const asked: NameRequest[] = [];
  held._currentValue = {
    ask: (request) => {
      asked.push(request);
      if (answer instanceof Error) return Promise.reject(answer);
      return Promise.resolve(
        typeof answer === "number" ? new Response("{}", { status: answer }) : Response.json(answer),
      );
    },
    store: {
      nameReported(hidden) {
        hideName(hidden);
        crowd([card]);
      },
    },
  };
  const crowd = (cards: readonly HumanCard[]): void => {
    state = withCrowd(state, unnamed({ cards }));
    live.set({ ...props, state });
    drawn.push(html());
  };
  const drawn: string[] = [];
  const props = {
    state,
    lang: more.lang ?? ("fr" as const),
    slot: card.slot,
    isAway: more.isAway ?? false,
  };
  const focus = vi.fn();
  const live = mountLive(ReportName, props, (tree) => {
    const said = walk(tree).find(
      ({ props: one }) => (one as { "data-testid"?: string })["data-testid"] === "report-name-said",
    ) as ReactElement<{ ref: { current: unknown } }> | undefined;
    if (said !== undefined) said.props.ref.current = { focus };
  });
  const html = (): string => renderToStaticMarkup(live.tree() as ReactNode);
  const press = async (): Promise<void> => {
    const button = walk(live.tree()).find(({ type }) => type === "button") as
      ReactElement<{ onClick: () => void }> | undefined;
    button?.props.onClick();
    await answersIn();
  };
  return {
    asked,
    html,
    press,
    focus,
    live,
    crowd,
    drawn,
    name: () => humansBySlot(state).get(12)?.name,
  };
}

afterEach(() => {
  held._currentValue = null;
  forgetHiddenNames();
});

describe("« Signaler ce nom », en bas de la fiche d'un joueur", () => {
  it("n'existe que pour un nom choisi, chez un autre, quand les noms sont ouverts, avec un serveur", () => {
    expect(stage({}).html()).toContain(">Signaler ce nom</button>");
    expect(stage({}, NAMED, { isAway: true }).html()).toBe("");
    expect(stage({}, humanCard(12)).html()).toBe("");
    expect(stage({}, NAMED, { tier: TIER - 1 }).html()).toBe("");
    expect(stage({}, { ...NAMED, slot: allied().slot }).html()).toBe("");
    stage({});
    held._currentValue = null;
    const live = mountLive(ReportName, {
      ...{ state: withCrowd(allied(), { cards: [NAMED] }), lang: "fr" as const, slot: 12 },
    });
    expect(live.tree()).toBeNull();
  });

  it("envoie la place et le nom qu'on voit, puis l'espèce le remplace et le lien devient un mot", async () => {
    const t = stage({ reported: "done", species: SPECIES });
    await t.press();
    expect(t.asked).toEqual([{ signaler: { place: 12, nom: "Vilain" } }]);
    expect(t.name()).toBe(SPECIES);
    expect(t.html()).toContain(">Nom signalé</p>");
    expect(t.html()).not.toContain("<button");
    expect(t.focus).toHaveBeenCalledOnce();
  });

  it("pendant l'envoi, un second toucher ne renvoie rien", async () => {
    const t = stage({ reported: "limit", species: null });
    const [first, second] = [t.press(), t.press()];
    expect(t.html()).toContain(">Signaler ce nom…</button>");
    await Promise.all([first, second]);
    expect(t.asked).toHaveLength(1);
  });

  it.each([
    ["une coupure", new Error("coupure"), "Le signalement n’est pas parti."],
    ["une panne", 500, "Le signalement n’est pas parti."],
    ["une réponse illisible", { reported: "peut-être" }, "Le signalement n’est pas parti."],
    ["sans espèce", { reported: "done", species: null }, "Le signalement n’est pas parti."],
    ["trop de demandes", 429, "Trop de demandes."],
    ["la limite des vingt-quatre heures", { reported: "limit", species: null }, LIMIT],
  ])("%s se dit sous le lien, qui reste ; le nom aussi", async (_, answer, text) => {
    const t = stage(answer);
    await t.press();
    expect(t.html()).toContain(text);
    expect(t.html()).toContain(">Signaler ce nom</button>");
    expect(t.name()).toBe("Vilain");
    await t.press();
    expect(t.asked).toHaveLength(2);
  });

  it("le joueur a changé de nom entre-temps : dit à la place du lien", async () => {
    const t = stage({ reported: "gone", species: null });
    await t.press();
    expect(t.html()).toContain(">Ce joueur ne porte plus ce nom.</p>");
    expect(t.html()).not.toContain("<button");
  });

  it("une panne se lit en corail, un refus non", async () => {
    expect(declared(css, ".report-name > .is-failed", "color")).toBe("var(--coral)");
    expect(declared(css, ".report-name > p", "color")).toBe("var(--text-soft)");
    const failed = stage(500);
    await failed.press();
    expect(failed.html()).toMatch(/<p class="is-failed"[^>]*>Le signalement n’est pas parti/);
    for (const answer of [{ reported: "limit", species: null }, 429]) {
      const refused = stage(answer);
      await refused.press();
      expect(refused.html()).not.toContain("is-failed");
    }
  });

  it("la réussite ne retire jamais le bloc, même un rendu", async () => {
    const t = stage({ reported: "done", species: SPECIES });
    await t.press();
    expect(t.drawn).toHaveLength(1);
    expect(t.drawn[0]).toContain('data-testid="report-name"');
    expect(t.drawn[0]).not.toContain("<button");
  });

  it("réponse perdue, puis la visite cache le nom : Nom signalé", async () => {
    const t = stage(new Error("coupure"));
    await t.press();
    hideName({ name: "Vilain", species: SPECIES });
    t.crowd([NAMED]);
    expect(t.html()).toContain(">Nom signalé</p>");
    expect(t.html()).not.toContain("<button");
  });

  it("réponse perdue, puis le nom s'en va sans être caché : il ne le porte plus", async () => {
    const t = stage(500);
    await t.press();
    t.crowd([humanCard(12)]);
    expect(t.html()).toContain(">Ce joueur ne porte plus ce nom.</p>");
    expect(t.html()).not.toContain("Réessayez");
  });

  it.each(["done", "gone"] as const)(
    "un nouveau nom, fiche ouverte, après « %s » : le lien revient, l'ancien résultat part",
    async (reported) => {
      const t = stage({ reported, species: reported === "done" ? SPECIES : null });
      await t.press();
      t.crowd([{ ...NAMED, name: "Mirtal" }]);
      expect(t.html()).toContain(">Signaler ce nom</button>");
      expect(t.html()).not.toMatch(/Nom signalé|ne porte plus/);
      await t.press();
      expect(t.asked[1]).toEqual({ signaler: { place: 12, nom: "Mirtal" } });
    },
  );

  it("tout le jeu reçoit le comptoir des signalements", () => {
    const root = disk.readFileSync(new URL("../main.tsx", import.meta.url), "utf8");
    const [, inside] = root.split("<NameReports.Provider value={reportDesk}>");
    expect(inside?.split("</NameReports.Provider>")[0]).toContain("<SeasonGate");
  });

  it("en anglais", async () => {
    const t = stage({ reported: "done", species: SPECIES }, NAMED, { lang: "en" });
    expect(t.html()).toContain(">Report this name</button>");
    await t.press();
    expect(t.html()).toContain(">Name reported</p>");
  });
});
