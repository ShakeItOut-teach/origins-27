import { describe, expect, it } from "vitest";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";

const css = ["DonationPanel", "DonationFigure", "AllianceTechs"].map((name) =>
  readSheet(`../ui/${name}.css`),
);
const rule = (selector: string): string => ruleOf(css.join("\n"), selector);
const under = (query: string): string =>
  css.map((sheet) => sheet.split(`@media (${query}) {`)[1]?.split("\n}")[0] ?? "").join("\n");

describe("le panneau du don sur la page (ADR 0203)", () => {
  it("la page entière lui laisse sa place, les notes du moment comprises", () => {
    const page = rule(".page:has(.donation-panel)");
    expect(page).toMatch(/--panel-room: \d+px;/);
    expect(page).toMatch(/padding-bottom: calc\([^;]*var\(--tabs-room\) \+ var\(--panel-room\)/);
    expect(rule(".alliance-techs")).not.toContain("padding-bottom");
  });

  it("écran court : le panneau suit la liste", () => {
    const short = under("max-height: 479px");
    expect(short).toMatch(/\.page:has\(\.donation-panel\) \{\s*--panel-room: 0px;/);
    expect(short).toMatch(/\.donation-panel \{\s*position: static;\s*max-height: none;/);
    expect(short).toMatch(/z-index: auto;/);
  });

  it("écran bas : la règle qui resserre le titre vise la rangée qui porte sa hauteur", () => {
    const [, row = ""] =
      /\.edge-page:has\(\.donation-panel\) (\.edge-\w+) \{\s*min-height: 32px;/.exec(
        under("max-height: 700px"),
      ) ?? [];
    expect(ruleOf(readSheet("../ui/EdgeTabs.css"), row)).toContain("min-height: var(--touch);");
  });

  it("un filet et l'ombre des choses qui flottent le séparent de la page (G-46, G-47)", () => {
    expect(rule(".donation-panel")).toContain("border-top: var(--line);");
    expect(rule(".donation-panel")).toContain("box-shadow: var(--float);");
  });

  it("il défile de haut en bas, jamais de côté, même quand un guide dépasse de son bouton", () => {
    expect(rule(".donation-panel")).toContain("overflow: hidden auto;");
  });

  it("au clavier, la recherche visée s'arrête entre les chiffres et le panneau (F-11)", () => {
    const row = rule(".tech-row");
    expect(row).toMatch(/scroll-margin-top: calc\(var\(--counters-room\) \+ var\(--day-room\)\);/);
    expect(row).toMatch(/scroll-margin-bottom: calc\([^;]*var\(--panel-room\)[^;]*--tabs-room/);
  });

  it("les trois chiffres du jour restent sous l'en-tête quand la page défile", () => {
    const day = rule(".donation-day");
    expect(day).toContain("position: sticky;");
    expect(day).toContain("top: var(--counters-room);");
    expect(day).toContain("z-index: var(--layer-page-action);");
    expect(day).toContain("background: var(--night);");
    expect(rule(".alliance-techs")).toContain("display: flex;");
  });

  it("les rubriques qui débordent montrent la dernière coupée en son milieu (G-19)", () => {
    const rail = css.join("\n").split("@supports (height: round(down, 1px, 1px)) {")[1] ?? "";
    expect(rail).toMatch(/round\(down, var\(--rail\) - var\(--rail-half\), var\(--touch\)\)/);
    expect(rail).toMatch(/round\(down, var\(--rail\), var\(--edge-count\) \* var\(--touch\)\)/);
  });
});

describe("chaque feuille ne porte que son composant (F-09)", () => {
  it("la liste ne règle ni le panneau ni ses chiffres", () => {
    const list = readSheet("../ui/AllianceTechs.css");
    expect(list).not.toMatch(/^\s*--panel-/m);
    expect(list).not.toMatch(/^\s*\.donation-/m);
  });

  it("chaque composant importe la feuille qui définit ses classes", () => {
    const sheets = ["DonationPanel", "DonationFigure"];
    for (const part of ["AllianceTechs", "DonationDay", "DonationDeal", "DonationPanel"]) {
      const code = readSheet(`../ui/${part}.tsx`);
      const names = [...code.matchAll(/className="(donation-[a-z]+)/g)].map(([, name]) => name);
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        const home = sheets.find((sheet) =>
          new RegExp(`\\.${String(name)}(?:,| \\{)`).test(readSheet(`../ui/${sheet}.css`)),
        );
        expect(code, `${part} : ${String(name)}`).toContain(`import "./${String(home)}.css";`);
      }
    }
  });
});

describe("ses mesures viennent de l'échelle", () => {
  it("interlignes, icônes et écarts permis (G-05, G-42, G-44)", () => {
    const all = css.join("\n");
    for (const [, height] of all.matchAll(/line-height: ([^;]+);/g))
      expect(["1", "1.1", "1.35"]).toContain(height);
    expect(all).not.toMatch(/(?:gap|padding|margin)[a-z-]*: [^;]*\b[1-9]\d*px/);
    expect(all).not.toMatch(/\bwidth: 16px/);
  });
});
