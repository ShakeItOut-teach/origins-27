import {
  DAY_MS,
  MICRO,
  advance,
  allianceView,
  applyOrder,
  createPlayer,
  donationPlan,
  donationsPerDay,
  partyOf,
  techThreshold,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, BALANCE, SEASON_DAYS } from "@o27/data";
import type { AllianceTechId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { gainFacts } from "../game/donation";
import type * as Donation from "../game/donation";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import type { Given } from "../game/useGiven";
import { AllianceTechs } from "./AllianceTechs";
import { DonationDay } from "./DonationDay";
import { DonationPanel } from "./DonationPanel";

vi.mock("../game/donation", async (original) => {
  const real = await original<typeof Donation>();
  return { ...real, gainFacts: vi.fn(real.gainFacts) };
});

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS + 3_600_000;
const NB = "\u00A0";
const TOP = techThreshold(BALANCE.alliance.tech.maxLevel);

function member(patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, nucleus: 6, vacuole: 9 },
      troops: partyOf({ hunter: 200 }),
      resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 100 * MICRO },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
      ...patch,
    },
    NOW,
  ).state;
}

function changed(state: PlayerState, change: Partial<NonNullable<PlayerState["alliance"]>>) {
  if (state.alliance === null) throw new Error("alliance attendue");
  return { ...state, alliance: { ...state.alliance, ...change } };
}

function withPoints(state: PlayerState, tech: AllianceTechId, points: number): PlayerState {
  const view = allianceView(state);
  if (view === null) throw new Error("alliance attendue");
  return changed(state, { tech: { ...view.tech, [tech]: points }, syncedAt: state.now });
}

function gave(state: PlayerState, tech: AllianceTechId, count: number): PlayerState {
  const step = applyOrder(state, { type: "donate", tech, count }, state.now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

const page = (state: PlayerState, lang: Lang = "fr"): string =>
  renderToStaticMarkup(createElement(AllianceTechs, { state, lang, onOrder: () => true }));

function panel(
  state: PlayerState,
  tech: AllianceTechId,
  asked = 1,
  given: Given | null = null,
): string {
  return renderToStaticMarkup(
    createElement(DonationPanel, {
      ...{ state, tech, asked, lang: "fr", given },
      onAsked: () => undefined,
      onOrder: () => true,
      onGive: () => undefined,
    }),
  );
}

const tag = (html: string, id: string): string =>
  new RegExp(`<[a-z]+[^>]*data-testid="${id}"[^>]*>`).exec(html)?.[0] ?? "";
const words = (html: string): string =>
  html.replaceAll(/<[^>]*>/g, " ").replaceAll(/[\s\u202F]+/g, " ");
const off = (html: string, id: string): boolean => tag(html, id).includes("disabled");

function plain(state: PlayerState): AllianceTechId {
  const advised = allianceView(state)?.recommended;
  const id = ALLIANCE_TECH_IDS.find((tech) => tech !== advised);
  if (id === undefined) throw new Error("recherche attendue");
  return id;
}

describe("la page des recherches de l'alliance (ADR 0203)", () => {
  it("s'ouvre sur la recherche conseillée, avec un seul bouton pour donner", () => {
    const state = member();
    const advised = allianceView(state)?.recommended ?? "";
    const html = page(state);
    expect(tag(html, `tech-${advised}`)).toContain('aria-pressed="true"');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/data-kind="main"/g)).toHaveLength(1);
    expect(html.match(/data-testid="donate-/g)).toHaveLength(1);
    expect(off(html, `donate-${advised}`)).toBe(false);
    for (const id of ALLIANCE_TECH_IDS) expect(tag(html, `tech-${id}`)).toContain("aria-pressed");
  });

  it("dit les dons restants, ce que j'ai donné et ce que j'ai gagné aujourd'hui", () => {
    const state = member();
    const most = donationsPerDay(state);
    const none = page(state);
    expect(tag(none, "donation-day-left")).toContain(
      `Dons restants aujourd’hui${NB}: ${String(most)} sur ${String(most)}`,
    );
    const html = page(gave(state, plain(state), 5));
    expect(tag(html, "donation-day-left")).toContain(`: ${String(most - 5)} sur ${String(most)}`);
    expect(tag(html, "donation-day-given")).toContain("500 d’ATP, 300 de lipides");
    expect(tag(html, "donation-day-earned")).toContain(`vos dons${NB}: 200`);
    expect(words(html)).toContain("+200 gagné ce jour");
  });

  it("le compte des dons restants s'écrit collé, dans les deux langues (G-35)", () => {
    const state = gave(member(), "membrane", 3);
    const most = donationsPerDay(state);
    for (const lang of ["fr", "en"] as const)
      expect(page(state, lang)).toContain(`>${String(most - 3)}<small>/${String(most)}</small>`);
  });

  it("ce qui change au niveau suivant se dit par une icône, jamais par une flèche tapée (G-03)", () => {
    let state = member();
    for (const [index, tech] of ALLIANCE_TECH_IDS.entries())
      state = withPoints(state, tech, techThreshold(index % 6));
    for (const [lang, then] of [
      ["fr", "Attaque +6 %, puis Attaque +9 %"],
      ["en", "Attack +6 %, then Attack +9 %"],
    ] as const) {
      const html = page(withPoints(state, "pack", techThreshold(2)), lang);
      expect(html).not.toMatch(/[→←↑↓]/);
      expect(html).toContain(then);
    }
  });

  it("les deux recherches de l'entraide sont dans la liste, avec les autres", () => {
    let state = member();
    for (const id of ["donations", "helping"] as const)
      state = withPoints(state, id, techThreshold(1));
    for (const [lang, names] of [
      ["fr", ["Dons généreux", "Entraide vive", "Dons par jour +2, puis Dons par jour +4"]],
      ["en", ["Generous giving", "Lively help", "Donations per day +2, then Donations per day +4"]],
    ] as const) {
      const html = page(state, lang);
      for (const name of names) expect(html).toContain(name);
    }
    expect(page(state)).toContain("Aide des alliés +2 %, puis Aide des alliés +4 %");
  });

  it("changer de recherche annonce son nom et son niveau", () => {
    const html = panel(member(), "membrane");
    const live = /<div[^>]*aria-live="polite"[^>]*>(.*?)<\/div>/.exec(html);
    expect(live?.[0]).toContain('aria-atomic="true"');
    expect(live?.[1]).toContain("<h3");
    expect(live?.[1]).toContain("Membrane commune</h3>");
    expect(live?.[1]).toContain('data-testid="donation-level"');
    expect(live?.[1]).not.toContain("<button");
  });

  it("juste après un don, la page dit ce qui vient de bouger", () => {
    const state = member();
    const tech = plain(state);
    const lot = donationPlan(state, tech).lots[16];
    if (lot === undefined) throw new Error("lot attendu");
    const given: Given = { ...lot, count: 17, tech, key: 1 };
    const after = gave(state, tech, 17);
    const day = renderToStaticMarkup(
      createElement(DonationDay, { state: after, lang: "fr", given }),
    );
    expect(words(day)).toContain("−17");
    expect(words(day)).toContain("+1 700 +1 020");
    expect(day).toMatch(/class="donation-word is-gain" data-rest="gagné ce\u00A0jour">\+680</);
    expect(panel(after, tech, 1, given)).toContain("is-fresh");
    const other = ALLIANCE_TECH_IDS.find((id) => id !== tech) ?? tech;
    expect(panel(after, other, 1, given)).not.toContain("is-fresh");
  });

  it("les Jonctions ajoutent leurs dons du jour", () => {
    const base = member();
    const state = { ...base, organelles: { ...base.organelles, junctions: 4 } };
    const most = donationsPerDay(state);
    expect(most).toBeGreaterThan(BALANCE.alliance.donation.perDay);
    expect(tag(page(state), "donation-day-left")).toContain(`sur ${String(most)}`);
  });

  it("aucune recherche conseillée, toutes au maximum : la page s'ouvre sur la première", () => {
    const tech = Object.fromEntries(ALLIANCE_TECH_IDS.map((id) => [id, TOP]));
    const state = changed(member(), {
      tech: tech as Record<AllianceTechId, number>,
      recommended: null,
    });
    const html = page(state);
    expect(tag(html, `tech-${ALLIANCE_TECH_IDS[0]}`)).toContain('aria-pressed="true"');
    expect(html).toContain('data-testid="donation-top"');
    expect(html).not.toContain('data-kind="main"');
  });
});

describe("le panneau de la recherche choisie", () => {
  it("la mention du gain est sur la ligne de la jauge, au niveau 0 comme au dernier", () => {
    const tech = plain(member());
    const line = (points: number): string => {
      const html = panel(withPoints(member(), tech, points), tech);
      return words(/<p class="donation-gauge".*?<\/p>/.exec(html)?.[0] ?? "");
    };
    expect(line(0)).toContain("au niveau 1");
    expect(line(TOP)).toContain("pour votre cellule");
  });

  it("dit ce que je donne, ce que je gagne et ce qu'elle gagne, fois le nombre choisi", () => {
    const state = member();
    const tech = plain(state);
    const one = words(panel(state, tech));
    expect(one).toContain("100 60 vous donnez");
    expect(one).toContain("+40 vous gagnez");
    expect(one).toContain("+40 elle gagne");
    expect(one).toMatch(/Donner $/);
    const many = words(panel(state, tech, 17));
    expect(many).toContain("1 700 1 020 vous donnez");
    expect(many).toContain("+680 vous gagnez");
    expect(many).toContain("Donner × 17");
  });

  it("le nombre reste entre un et ce qui est possible maintenant", () => {
    const base = member();
    const state = { ...base, resources: { ...base.resources, sugar: 350 * MICRO } };
    const tech = plain(state);
    const html = panel(state, tech, 20);
    expect(tag(html, "donation-range")).toContain('max="3"');
    expect(tag(html, "donation-range")).toContain('value="3"');
    expect(tag(html, "donation-range")).toContain("3 sur 3");
    expect(words(html)).toContain("Max 3");
    expect(words(html)).toContain("Donner × 3");
  });

  it("un seul don possible : le curseur et « Max » sont éteints", () => {
    const base = member();
    const state = { ...base, resources: { ...base.resources, sugar: 150 * MICRO } };
    const html = panel(state, plain(state));
    expect(off(html, "donation-range")).toBe(true);
    expect(off(html, "donation-max")).toBe(true);
    expect(words(html)).toContain("Max 1");
    const thumb = "background: var(--text-soft);";
    const sheet = readSheet("../ui/SliderTrack.css");
    expect(ruleOf(sheet, ".slider-track-range:disabled")).toContain("cursor: default;");
    for (const part of ["-webkit-slider-thumb", "-moz-range-thumb"])
      expect(ruleOf(sheet, `.slider-track-range:disabled::${part}`)).toContain(thumb);
  });

  it("il manque une ressource : le bouton s'éteint, elle est en corail, et le chemin est dit", () => {
    const base = member();
    const state = { ...base, resources: { ...base.resources, bricks: 22 * MICRO } };
    const tech = plain(state);
    const html = panel(state, tech);
    expect(off(html, `donate-${tech}`)).toBe(true);
    expect(tag(html, "donation-cost-bricks")).toContain("data-missing");
    expect(tag(html, "donation-cost-sugar")).not.toContain("data-missing");
    expect(html).toContain('data-testid="missing-bricks"');
    expect(html).toMatch(/data-testid="birth-path-/);
    expect(html).not.toContain('data-testid="donation-range"');
    const why = /aria-describedby="([^"]+)"/.exec(tag(html, `donate-${tech}`))?.[1] ?? "?";
    expect(html).toContain(`id="${why}"`);
  });

  it("les dons du jour finis : le bouton dit quand ils reviennent", () => {
    const base = member();
    const tech = plain(base);
    const html = panel(gave(base, tech, donationsPerDay(base)), tech);
    expect(off(html, `donate-${tech}`)).toBe(true);
    expect(words(html)).toContain("Vos dons du jour sont faits.");
    expect(words(html)).toContain("Donner dans 23 h 00");
  });

  it("le dernier jour, dons finis : le bouton ne promet plus leur retour", () => {
    const base = { ...member(), now: SEASON + (SEASON_DAYS - 1) * DAY_MS + 3_600_000 };
    const tech = plain(base);
    const html = panel(gave(base, tech, donationsPerDay(base)), tech);
    expect(off(html, `donate-${tech}`)).toBe(true);
    expect(words(html)).toContain("Vos dons du jour sont faits.");
    expect(words(html)).toMatch(/ Donner $/);
  });

  it("refusé, le don dit quand même ce que la recherche prendrait, plafond compris", () => {
    const base = member();
    const tech = plain(base);
    const near = withPoints(base, tech, TOP - 20);
    const short = { ...near, resources: { ...near.resources, bricks: 0 } };
    expect(words(panel(short, tech))).toContain("+20 elle gagne");
  });

  it("au maximum : plus de prix, de curseur ni de bouton, et le gain reste", () => {
    const base = member();
    const html = panel(withPoints(base, "pack", TOP), "pack");
    expect(words(html)).toContain("Au maximum");
    expect(html).not.toMatch(/data-testid="(donate-|donation-range|donation-gauge|donation-cost)/);
    expect(html).toContain('aria-label="Attaque');
  });

  it("au niveau 0, le gain montré est celui du niveau 1, et il le dit", () => {
    const base = member();
    expect(words(panel(withPoints(base, "membrane", 10), "membrane"))).toContain("au niveau 1");
    expect(words(panel(withPoints(base, "membrane", techThreshold(2)), "membrane"))).toContain(
      "pour votre cellule",
    );
  });

  it("sans cellule fille, le pour cent remplace un gain de zéro", () => {
    const base = member({ troops: partyOf() });
    const html = panel(withPoints(base, "pack", techThreshold(2)), "pack");
    expect(html).toContain(`Attaque${NB}: +6${NB}%`);
  });

  it("un officier peut conseiller une autre recherche ; elle est alors marquée", () => {
    const base = member();
    const tech = plain(base);
    const advised = allianceView(base)?.recommended ?? tech;
    expect(panel(base, tech)).not.toContain("recommend-");
    expect(panel(base, advised)).toContain('data-testid="donation-advised"');
    const officer = changed(base, { points: BALANCE.alliance.officerPoints });
    expect(tag(panel(officer, tech), `recommend-${tech}`)).toContain(
      translate("fr", "action.recommend"),
    );
    expect(panel(officer, advised)).not.toContain("recommend-");
    expect(panel(withPoints(officer, tech, TOP), tech)).not.toContain("recommend-");
    expect(panel(officer, tech).match(/data-kind="main"/g)).toHaveLength(1);
  });

  it("le « ? » fermé ne calcule pas le niveau suivant", () => {
    vi.mocked(gainFacts).mockClear();
    expect(panel(member(), "membrane")).not.toContain("donation-next");
    expect(gainFacts).toHaveBeenCalledOnce();
  });

  it("en anglais aussi, rien ne manque", () => {
    const html = words(page(gave(member(), "membrane", 2), "en"));
    expect(html).toContain("donations left");
    expect(html).toContain("you give");
    expect(html).not.toMatch(/alliance\.|\{[a-z]+\}/);
  });
});
