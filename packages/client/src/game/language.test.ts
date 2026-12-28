import * as en from "@o27/data/texts-en";
import * as fr from "@o27/data/texts-fr";
import { beforeEach, describe, expect, it } from "vitest";
import { takeCrashes } from "./crash";
import { askNote, createLanguage } from "./language";
import { createPart } from "./lazyPart";
import type { GameTexts, Lang } from "./spoken";

const TEXTS: Readonly<Record<Lang, GameTexts>> = { fr, en };
const KEY = "o27.langue";
const quiet = () =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });
declare const setImmediate: (run: () => void) => void;

function device(options: { kept?: string; languages?: readonly string[]; down?: Lang[] }) {
  const kept = new Map(options.kept === undefined ? [] : [[KEY, options.kept]]);
  const down = new Set<Lang>(options.down);
  const loads: Lang[] = [];
  const shown: Lang[] = [];
  const later: { run: () => void; ms: number }[] = [];
  const reloads: (string | undefined)[] = [];
  const network = new EventTarget();
  const part = (lang: Lang) =>
    createPart(() => {
      loads.push(lang);
      return down.has(lang)
        ? Promise.reject(new Error("réseau coupé"))
        : Promise.resolve(TEXTS[lang]);
    });
  const shelf = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      kept.set(key, value);
    },
  };
  const language = createLanguage(
    {
      shelf,
      languages: options.languages ?? ["fr-FR"],
      network,
      later: (run, ms) => later.push({ run, ms }),
      reload: () => reloads.push(kept.get(KEY)),
      show: (lang) => shown.push(lang),
    },
    { fr: part("fr"), en: part("en") },
  );
  return { language, kept, down, loads, shown, later, reloads, network };
}

const lost = () => {
  throw new Error("aucune langue");
};

beforeEach(() => {
  takeCrashes();
});

describe("le jeu s'ouvre dans la langue du joueur, et ne charge qu'elle", () => {
  it.each([
    ["en", ["fr-FR"], "en"],
    ["fr", ["en-US"], "fr"],
    [undefined, ["fr-FR"], "fr"],
    [undefined, ["de-DE"], "en"],
  ] as const)("choix %s, appareil %s : %s", async (kept, languages, expected) => {
    const { language, loads, shown } = device({ ...(kept && { kept }), languages });
    await language.open(lost);
    expect(language.lang()).toBe(expected);
    expect(loads).toEqual([expected]);
    expect(shown).toEqual([expected]);
  });

  it("sa langue ne vient pas, l'autre est là : le jeu s'ouvre dans l'autre, son choix reste", async () => {
    const { language, kept } = device({ kept: "en", down: ["en"] });
    await language.open(lost);
    expect(language.lang()).toBe("fr");
    expect(kept.get(KEY)).toBe("en");
  });

  it("aucune ne vient : l'écran le dit, puis le jeu réessaie, de moins en moins vite", async () => {
    const { language, down, later } = device({ down: ["fr", "en"] });
    const told: Lang[] = [];
    let isOpen = false;
    const opening = language.open((lang) => told.push(lang)).then(() => (isOpen = true));
    for (let round = 0; round < 6; round += 1) {
      await quiet();
      expect(isOpen).toBe(false);
      later[round]?.run();
    }
    await quiet();
    expect(told).toEqual(Array(7).fill("fr"));
    expect(later.map(({ ms }) => ms)).toEqual([3000, 6000, 12000, 24000, 48000, 60000, 60000]);
    down.clear();
    later[6]?.run();
    await opening;
    expect(language.lang()).toBe("fr");
  });

  it("aucune ne vient : le retour du réseau ouvre le jeu", async () => {
    const { language, down, network } = device({ down: ["fr", "en"] });
    const opening = language.open(() => undefined);
    await quiet();
    down.clear();
    network.dispatchEvent(new Event("online"));
    await opening;
    expect(language.lang()).toBe("fr");
  });
});

describe("changer de langue", () => {
  it("la langue ne change qu'une fois l'autre arrivée, et le choix est gardé", async () => {
    const { language, kept, loads } = device({});
    await language.open(lost);
    const seen: [Lang, string | undefined][] = [];
    language.subscribe(() => seen.push([language.lang(), language.ask()?.status]));
    language.change();
    expect([language.lang(), askNote(language.ask()), kept.get(KEY)]).toEqual([
      "fr",
      "language.wait",
      undefined,
    ]);
    language.change();
    await quiet();
    expect(seen).toEqual([
      ["fr", "waiting"],
      ["en", undefined],
    ]);
    expect(kept.get(KEY)).toBe("en");
    expect(loads).toEqual(["fr", "en"]);
  });

  it("revenir à une langue déjà là ne fait rien attendre", async () => {
    const { language, loads } = device({});
    await language.open(lost);
    language.change();
    await quiet();
    language.change();
    expect([language.lang(), language.ask()]).toEqual(["fr", null]);
    expect(loads).toEqual(["fr", "en"]);
  });

  it("elle ne vient pas : la langue reste, le choix aussi ; réessayer, puis recharger dans l'autre", async () => {
    const { language, kept, reloads } = device({ kept: "fr", down: ["en"] });
    await language.open(lost);
    language.change();
    await quiet();
    expect([language.lang(), kept.get(KEY)]).toEqual(["fr", "fr"]);
    expect(askNote(language.ask())).toBe("language.failed");
    language.change();
    await quiet();
    expect(askNote(language.ask())).toBe("language.stuck");
    expect(reloads).toEqual([]);
    language.change();
    expect(reloads).toEqual(["en"]);
    expect(takeCrashes()).toEqual(["morceau_absent", "morceau_absent"]);
  });

  it("le réseau revient : la langue demandée arrive seule, sans recharger", async () => {
    const { language, down, reloads } = device({ down: ["en"] });
    await language.open(lost);
    language.change();
    await quiet();
    down.clear();
    language.again();
    await quiet();
    expect([language.lang(), language.ask(), reloads]).toEqual(["en", null, []]);
  });

  it("l'écran quitté après l'échec : la demande s'oublie, le réseau ne change plus la langue", async () => {
    const { language, down } = device({ down: ["en"] });
    await language.open(lost);
    language.change();
    language.forget();
    expect(askNote(language.ask())).toBe("language.wait");
    await quiet();
    language.forget();
    down.clear();
    language.again();
    await quiet();
    expect([language.lang(), language.ask()]).toEqual(["fr", null]);
  });

  it("un stockage plein ne bloque pas le changement", async () => {
    const { language } = device({});
    const full = createLanguage(
      {
        shelf: {
          getItem: () => null,
          setItem: () => {
            throw new Error("plein");
          },
        },
        languages: ["fr"],
        network: new EventTarget(),
        later: () => undefined,
        reload: () => undefined,
        show: () => undefined,
      },
      { fr: createPart(() => Promise.resolve(fr)), en: createPart(() => Promise.resolve(en)) },
    );
    await full.open(lost);
    full.change();
    await quiet();
    expect([full.lang(), full.ask(), language.lang()]).toEqual(["en", null, "fr"]);
  });
});
