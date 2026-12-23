import { describe, expect, it, vi } from "vitest";
import { readSheet, readTokens } from "../game/tokenSheet.fixture";
import { showMs } from "../game/useCapsuleRun";
import { sceneOf } from "./capsuleScene.fixture";
import { revealFor } from "./reveals.fixture";

vi.mock("../game/tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));

const css = ["Hatch.css", "Essence.css"].map((name) => readSheet(`../ui/${name}`)).join("\n");
const ms = (token: string): number => readTokens().seconds(token) * 1000;

function endsOf(animation: string, html: string): number[] {
  const played = new RegExp(`animation:\\s*${animation} ([^;]+);`).exec(css)?.[1] ?? "";
  const [duration, late] = [...played.matchAll(/var\((--dur-[\w-]+)\)/g)].map(([, name]) =>
    ms(name ?? ""),
  );
  const lag = /\* var\((--[\w-]+-lag)\)\)/.exec(played)?.[1];
  const lags =
    lag === undefined
      ? [1]
      : [...html.matchAll(new RegExp(`${lag}:([\\d.]+)`, "g"))].map(([, one]) => Number(one));
  return lags.map((one) => (duration ?? NaN) + (late ?? 0) * one);
}

describe("la scène d'essences ne se fige qu'une fois tout posé (ADR 0166)", () => {
  const cases = [3, 5, 7, 10].flatMap((cells) =>
    [false, true].map((guaranteed) => ({ cells, guaranteed })),
  );

  it.each(cases)("$cells essences, coffre garanti : $guaranteed", ({ cells, guaranteed }) => {
    const reveal = revealFor("rare", "cells", { cells, guaranteed });
    const html = sceneOf(reveal);
    const essences = endsOf("essence-out", html);
    const loot = endsOf("loot-out", html);
    expect(essences).toHaveLength(cells);
    expect(loot).toHaveLength(guaranteed ? 4 : 3);
    const last = Math.max(
      ...essences,
      ...loot,
      ...endsOf("essence-fill", html),
      ...endsOf("essence-uncover", html),
    );
    expect(showMs(reveal)).toBeCloseTo(last, 5);
  });

  it("dix essences sont posées en deux secondes au plus, vibration comprise", () => {
    const reveal = revealFor("rare", "cells", { cells: 10, guaranteed: true });
    expect(ms("--dur-chest-shake") + showMs(reveal)).toBeLessThanOrEqual(2000);
  });

  it("posée d’un toucher, plus rien ne bouge, la jauge comprise", () => {
    const calm = /([^{}]*\.is-calm[^{}]*)\{\s*animation: none;/.exec(css)?.[1] ?? "";
    const stopped = calm.split(",").map((one) => one.trim());
    expect(stopped).toContain(".capsule-scene.is-calm *");
    const pseudo = [...css.matchAll(/(::[\w-]+) \{[^{}]*animation:/g)].map(([, one]) => one);
    expect(pseudo.length).toBeGreaterThan(0);
    for (const one of pseudo) expect(stopped).toContain(`.capsule-scene.is-calm *${one ?? ""}`);
    const strong = [...css.matchAll(/([^{}]+)\{[^{}]*animation(?:-name)?:(?! none)/g)]
      .flatMap(([, selectors]) => (selectors ?? "").split(/,\s*\n/))
      .filter((one) => (one.match(/\.[a-z]/g) ?? []).length > 2);
    expect(strong.length).toBeGreaterThan(0);
    for (const one of strong) expect(one).toMatch(/:not\(\.is-calm\)|\.is-closed|\.is-shaking/);
  });

  it("un héros déjà à vous : les gains sont posés avant la fin, en une seconde au plus", () => {
    for (const guaranteed of [false, true]) {
      const reveal = revealFor("rare", "double", { guaranteed });
      const last = Math.max(...endsOf("loot-out", sceneOf(reveal)));
      expect(last).toBeGreaterThan(ms("--dur-chest"));
      expect(showMs(reveal)).toBeGreaterThanOrEqual(last - 0.001);
      expect(showMs(reveal)).toBeLessThanOrEqual(1000);
    }
  });

  it("la bouche de la capsule se mesure sur un repère qui ne bouge pas", () => {
    const html = sceneOf(revealFor("mythic", "new"));
    const shell = html.slice(
      html.indexOf('class="capsule-egg"'),
      html.indexOf("</button>", html.indexOf('class="capsule-egg"')),
    );
    expect(html).toContain('class="capsule-mouth"');
    expect(shell).not.toContain("capsule-mouth");
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, one]) =>
      one?.includes(".capsule-mouth"),
    );
    expect(rules.length).toBeGreaterThan(0);
    for (const [, , body] of rules) expect(body).not.toMatch(/animation|transform|transition/);
  });
});
