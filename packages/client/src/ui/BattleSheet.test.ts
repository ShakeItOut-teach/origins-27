import { describe, expect, it, vi } from "vitest";
import { battleRules, battleWhy } from "../game/battleWhy";
import type * as Why from "../game/battleWhy";
import { fought, old, render, report, simulated } from "./battleSheet.fixture";

vi.mock("../game/battleWhy", async (original) => {
  const real = await original<typeof Why>();
  return { ...real, battleWhy: vi.fn(real.battleWhy), battleRules: vi.fn(real.battleRules) };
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
const sheet = (name: string): string =>
  disk.readFileSync(new URL(`./${name}.css`, import.meta.url), "utf8");

const visible = (html: string): string =>
  html.replaceAll(/<span class="voice-only">[^<]*<\/span>/g, "").replaceAll(/<[^>]*>/g, " ");
const camp = (html: string, id: string): string =>
  new RegExp(`<section[^>]*data-testid="battle-${id}".*?</section>`, "s").exec(html)?.[0] ?? "";

describe("le rapport d'un combat (ADR 0168)", () => {
  it("dans l'ordre : l'issue, le bilan du pillage, les deux camps, l'explication", () => {
    const html = render(report());
    const order = ["battle-outcome", "battle-spoils", "battle-attacker", "battle-defender"].map(
      (id) => html.indexOf(`data-testid="${id}"`),
    );
    order.push(html.indexOf('data-testid="battle-why"'));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(visible(html)).toContain("Victoire");
    expect(visible(html)).toContain("+640");
    expect(visible(render(report({ won: false, sugar: 0 })))).toMatch(/Défaite.*Aucun butin/s);
  });

  it("chaque camp montre son héros, son niveau, ses étoiles, et ses cellules filles", () => {
    const html = render(report());
    const attack = camp(html, "attacker");
    expect(attack).toContain("Hélicoprion");
    expect(attack).toContain('aria-label="Niveau 12"');
    expect(attack.match(/data-testid="battle-troop"/g)).toHaveLength(2);
    expect(visible(attack)).toMatch(/160.*−12.*120.*0/s);
    const defense = camp(html, "defender");
    expect(defense).toContain("Limule");
    expect(visible(defense)).toMatch(/84.*−21/s);
  });

  it("un héros en place sans effet au combat est nommé, jamais « Sans héros »", () => {
    const hero = { hero: "heros-ichtyosaure", level: 12, stars: 3, percent: 0 } as const;
    const html = render(report({ battle: { ...fought, attacker: { ...fought.attacker, hero } } }));
    const attack = camp(html, "attacker");
    expect(visible(attack)).toContain("Ichtyosaure");
    expect(attack).toContain('aria-label="Niveau 12"');
    expect(visible(attack)).not.toMatch(/Sans héros|%/);
    const { hero: gone, ...empty } = fought.attacker;
    expect(gone).toBeDefined();
    const none = camp(render(report({ battle: { ...fought, attacker: empty } })), "attacker");
    expect(visible(none)).toContain("Sans héros");
  });

  it("la rareté du héros est écrite, pas seulement colorée (G-57)", () => {
    const html = render(report());
    expect(visible(camp(html, "attacker"))).toContain("Rare");
    expect(visible(camp(html, "defender"))).toContain("Commun");
  });

  it("une proie de sorte inconnue n'emprunte pas l'épée de l'attaque", () => {
    const face = /data-testid="foe-face"([^>]*>.*?)<\/span>/s;
    const unseen = face.exec(render(old({ kind: "hunt", who: "h:1:2" })));
    const seen = face.exec(
      render(report({ kind: "hunt", who: "h:1:2", battle: { ...simulated, kind: "soft" } })),
    );
    expect(unseen).not.toBeNull();
    expect(unseen?.[1]).not.toContain("<svg");
    expect(seen?.[1]).toContain("<svg");
  });

  it("l'explication pliée et la légende fermée ne calculent rien (F-16)", () => {
    const html = render(report());
    expect(html).not.toMatch(/battle-gap|battle-why-attacker/);
    expect(battleWhy).not.toHaveBeenCalled();
    expect(battleRules).not.toHaveBeenCalled();
  });

  it("le pli de l'explication n'emploie pas le chevron qui mène ailleurs (G-04)", () => {
    const fold = /<details.*?<\/summary>/s.exec(render(report()))?.[0] ?? "";
    expect(fold).toContain('data-icon="unfold"');
    expect(fold).not.toContain('data-icon="next"');
  });

  it("votre camp se dit par un mot et une icône, jamais par la seule couleur (G-57)", () => {
    const html = render(report());
    expect(camp(html, "attacker")).toMatch(/data-mine="true".*data-icon="cell".*Vous/s);
    expect(camp(html, "defender")).not.toMatch(/data-mine="true"|Vous/);
    const attacked = render(report({ kind: "defense", battle: { ...fought, mine: "defender" } }));
    expect(camp(attacked, "defender")).toMatch(/data-mine="true".*Vous/s);
  });

  it("aucune marque de camp, ni sur le portrait ni devant le nom ; un allié, son seul dessin (ADR 0177)", () => {
    const wild = render(report());
    const player = render(report(), true, undefined, true);
    const ally = render(report({ kind: "escort" }));
    for (const html of [wild, player, ally]) {
      expect(html).not.toMatch(/cut-side-shape|data-relation/);
      expect(html).toMatch(/data-testid="battle-foe">[^<]+<\/span>/);
    }
    const names = [...ally.matchAll(/class="battle-camp-name">(.*?)<\/h3>/gs)].map(([, it]) => it);
    expect(names.filter((name) => name?.includes('data-icon="ally"'))).toHaveLength(1);
  });

  it("un organisme simulé : sa garde, sans héros ni cellules filles, et aucune perte inventée", () => {
    const defense = camp(render(report({ battle: simulated })), "defender");
    expect(visible(defense)).toContain("912");
    expect(visible(defense)).toContain("Sans héros");
    expect(visible(defense)).toContain("Sans cellules filles");
    expect(defense).not.toMatch(/battle-troop"|battle-losses|battle-hero"/);
  });

  it("une chasse montre son héros, dit « Sans héros », ou se tait quand elle ne l'a pas gardé", () => {
    const { hero, ...bare } = simulated.attacker;
    const chased = (attacker: typeof simulated.attacker, won = true): string => {
      const battle = { ...simulated, kind: "soft", attacker, attackerWon: won } as const;
      return render(report({ kind: "hunt", who: "h:1:2", won, battle }));
    };
    if (hero === undefined) throw new Error("héros attendu");
    for (const won of [true, false]) {
      const led = camp(chased({ ...bare, hero }, won), "attacker");
      expect(visible(led)).toMatch(/Hélicoprion.*Rare.*\+12/s);
      expect(led).toContain('aria-label="Niveau 12"');
      expect(led).toContain('data-testid="battle-hero"');
    }
    const alone = camp(chased({ ...bare, noHero: true }), "attacker");
    expect(visible(alone)).toContain("Sans héros");
    expect(chased(bare)).not.toMatch(/Sans héros|battle-no-hero|data-testid="battle-hero"/);
  });

  it("un vieux rapport sans détail reste lisible : l'issue, le butin, vos pertes, et l'aveu", () => {
    const html = render(old());
    expect(visible(html)).toMatch(/Victoire.*\+640.*−12.*n’a pas été gardé/s);
    expect(html).not.toMatch(/battle-facing|battle-why|battle-foe-at/);
  });

  it("un combat du fil, dont le butin est inconnu, ne parle ni de butin ni de suite", () => {
    const html = render(report({ sugar: 0 }), false);
    expect(html).not.toMatch(/battle-spoils|data-testid="story-next"/);
    const names = { attacker: "Ragophe", defender: "Limule", title: "Ragophe contre Limule" };
    const others = render(report(), false, names);
    expect(others).not.toMatch(/data-mine="true"|foe-face|battle-spoils/);
    expect(visible(others)).not.toMatch(/Victoire|Défaite|Vous/);
  });
});

describe("le style du rapport", () => {
  const FILES = ["BattleSheet", "BattleFacing", "BattleWhy", "BattleFoeAt", "FoeFace"].map(sheet);

  it("les feuilles sont bien lues", () => {
    for (const css of FILES) expect(css).toMatch(/\{/);
  });

  it("chaque espacement est un pas de l'échelle (G-44)", () => {
    const bad = FILES.flatMap((css) =>
      [...css.matchAll(/^\s*(?:gap|margin|padding)(?:-[a-z-]+)?: ([^;]+);/gm)]
        .map((found) => found[1] ?? "")
        .filter(
          (value) =>
            value
              .replaceAll(/var\(--space-[1-6]\)|max\(|env\(safe-area-inset-bottom\)|[,)]/g, "")
              .split(/\s+/)
              .filter((part) => !["", "0", "auto"].includes(part)).length > 0,
        ),
    );
    expect(bad).toEqual([]);
  });

  it("aucun cadre ni aucun fond dans les camps ni dans l'explication (G-49)", () => {
    for (const css of FILES.slice(1, 4))
      expect(css).not.toMatch(
        /\bborder(-(top|bottom|left|right))?: (?!0)|border-radius|background/,
      );
  });
});
