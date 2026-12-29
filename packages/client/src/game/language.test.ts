import * as en from "@o27/data/texts-en";
import * as fr from "@o27/data/texts-fr";
import { beforeEach, describe, expect, it } from "vitest";
import { CALL_MS } from "./callTime";
import { takeCrashes } from "./crash";
import { askNote, createLanguage } from "./language";
import { createPart } from "./lazyPart";
import type { Shelf } from "./shelf";
import type { GameTexts, Lang } from "./spoken";

const TEXTS: Readonly<Record<Lang, GameTexts>> = { fr, en };
const KEY = "o27.langue";
const RELOADED = "o27.langue-rechargee.v1";
declare const setImmediate: (run: () => void) => void;
const quiet = () =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

const shelfOf = (kept: Map<string, string>): Shelf => ({
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => {
    kept.set(key, value);
  },
});
const refused: Shelf = {
  getItem: () => {
    throw new Error("stockage refusé");
  },
  setItem: () => {
    throw new Error("stockage refusé");
  },
};

interface Options {
  readonly kept?: string;
  readonly languages?: readonly string[];
  readonly down?: readonly Lang[];
  readonly held?: readonly Lang[];
  readonly answers?: boolean;
  readonly marks?: Map<string, string>;
  readonly shelf?: Shelf | null;
  readonly tab?: Shelf | null;
}

function device(options: Options) {
  const kept = new Map(options.kept === undefined ? [] : [[KEY, options.kept]]);
  const down = new Set<Lang>(options.down);
  const held = new Set<Lang>(options.held);
  const stuck: (() => void)[] = [];
  const loads: Lang[] = [];
  const shown: Lang[] = [];
  const later: { run: () => void; ms: number }[] = [];
  const reloads: (string | undefined)[] = [];
  const network = new EventTarget();
  const part = (lang: Lang) =>
    createPart(async () => {
      loads.push(lang);
      if (held.has(lang)) await new Promise<void>((resolve) => stuck.push(resolve));
      if (down.has(lang)) throw new Error("réseau coupé");
      return TEXTS[lang];
    });
  const language = createLanguage(
    {
      shelf: options.shelf === undefined ? shelfOf(kept) : options.shelf,
      tab:
        options.tab === undefined
          ? shelfOf(options.marks ?? new Map<string, string>())
          : options.tab,
      languages: options.languages ?? ["fr-FR"],
      network,
      later: (run, ms) => later.push({ run, ms }),
      answers: () => Promise.resolve(options.answers ?? false),
      reload: () => reloads.push(kept.get(KEY)),
      show: (lang) => shown.push(lang),
    },
    { fr: part("fr"), en: part("en") },
  );
  const retries = () => later.filter(({ ms }) => ms !== CALL_MS);
  const lateCalls = async () => {
    for (const { run, ms } of [...later]) if (ms === CALL_MS) run();
    await quiet();
  };
  const arrive = async () => {
    held.clear();
    for (const go of stuck.splice(0)) go();
    await quiet();
  };
  const nextRound = async () => {
    await quiet();
    retries().at(-1)?.run();
    await quiet();
  };
  return {
    ...{ language, kept, down, held, loads, shown, reloads, network },
    ...{ later, retries, lateCalls, arrive, nextRound },
  };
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
    expect(language.ask()).toBeNull();
    expect(loads).toEqual([expected]);
    expect(shown).toEqual([expected]);
  });

  it.each([null, refused])("stockage absent ou refusé : la langue de l'appareil", async (shelf) => {
    const { language } = device({ shelf, tab: shelf });
    await language.open(lost);
    language.change();
    await quiet();
    expect([language.lang(), language.ask()]).toEqual(["en", null]);
  });
});

describe("la langue du joueur manque au démarrage", () => {
  it("ouvert dans l'autre langue : la rangée le dit, et la sienne revient seule au retour du réseau", async () => {
    const { language, kept, down, network } = device({ kept: "en", down: ["en"] });
    await language.open(lost);
    expect([language.lang(), askNote(language.ask())]).toEqual(["fr", "language.failed"]);
    language.forget();
    expect(askNote(language.ask())).toBe("language.failed");
    down.clear();
    network.dispatchEvent(new Event("online"));
    await quiet();
    expect([language.lang(), language.ask(), kept.get(KEY)]).toEqual(["en", null, "en"]);
  });

  it("la sienne revient aussi sans signal du réseau, sans jamais recharger la page", async () => {
    const { language, down, reloads, retries, nextRound } = device({
      ...{ kept: "en", down: ["en"], answers: true },
    });
    await language.open(lost);
    for (let round = 0; round < 6; round += 1) await nextRound();
    expect(retries().map(({ ms }) => ms)).toEqual([3000, 6000, 12000, 24000, 48000, 60000, 60000]);
    expect(language.lang()).toBe("fr");
    down.clear();
    await nextRound();
    expect([language.lang(), language.ask(), reloads]).toEqual(["en", null, []]);
  });

  it("réessayée par la rangée puis fiche fermée : la note revient, la langue aussi", async () => {
    const { language, held, down, arrive } = device({ kept: "en", down: ["en"] });
    await language.open(lost);
    held.add("en");
    down.clear();
    language.change();
    expect(askNote(language.ask())).toBe("language.wait");
    language.forget();
    expect(askNote(language.ask())).toBe("language.failed");
    await arrive();
    expect([language.lang(), language.ask()]).toEqual(["en", null]);
  });

  it("un fichier suspendu : au bout de CALL_MS l'autre langue ouvre le jeu, la sienne suit", async () => {
    const { language, lateCalls, arrive } = device({ kept: "en", held: ["en"] });
    const opening = language.open(lost);
    await quiet();
    await lateCalls();
    await opening;
    expect([language.lang(), askNote(language.ask())]).toEqual(["fr", "language.failed"]);
    await arrive();
    expect([language.lang(), language.ask()]).toEqual(["en", null]);
  });

  it("les deux suspendus : l'écran le dit, et la première arrivée ouvre le jeu", async () => {
    const { language, lateCalls, arrive } = device({ held: ["fr", "en"] });
    const told: Lang[] = [];
    const opening = language.open((lang) => told.push(lang));
    await quiet();
    await lateCalls();
    expect(told).toEqual([]);
    await lateCalls();
    expect(told).toEqual(["fr"]);
    await arrive();
    await opening;
    expect(language.lang()).toBe("fr");
  });
});

describe("aucune langue ne vient", () => {
  it("l'écran le dit dans la langue de la page, puis réessaie de moins en moins vite", async () => {
    const { language, shown, down, retries, nextRound } = device({
      ...{ kept: "en", down: ["fr", "en"] },
    });
    const told: Lang[] = [];
    const opening = language.open((lang) => told.push(lang));
    await quiet();
    expect([told, shown]).toEqual([["en"], ["en"]]);
    for (let round = 0; round < 6; round += 1) await nextRound();
    expect(told).toEqual(Array(7).fill("en"));
    expect(retries().map(({ ms }) => ms)).toEqual([3000, 6000, 12000, 24000, 48000, 60000, 60000]);
    down.clear();
    await nextRound();
    await opening;
    expect(language.lang()).toBe("en");
  });

  it("le retour du réseau ouvre le jeu", async () => {
    const { language, down, network } = device({ down: ["fr", "en"] });
    const opening = language.open(() => undefined);
    await quiet();
    down.clear();
    network.dispatchEvent(new Event("online"));
    await opening;
    expect(language.lang()).toBe("fr");
  });

  it("le site répond : un seul rechargement après deux tours, aucun autre sans une langue", async () => {
    const marks = new Map<string, string>();
    const first = device({ down: ["fr", "en"], answers: true, marks });
    void first.language.open(() => undefined);
    await first.nextRound();
    expect(first.reloads).toHaveLength(0);
    await first.nextRound();
    expect(first.reloads).toHaveLength(1);

    const second = device({ down: ["fr", "en"], answers: true, marks });
    const opening = second.language.open(() => undefined);
    for (let round = 0; round < 5; round += 1) await second.nextRound();
    expect(second.reloads).toHaveLength(0);
    second.down.clear();
    await second.nextRound();
    await opening;
    expect(marks.get(RELOADED)).not.toBe("1");
  });

  it.each([
    ["le site ne répond pas", { answers: false }],
    ["l'onglet ne garde rien", { answers: true, tab: refused }],
    [
      "l'onglet oublie ce qu'on y écrit",
      { answers: true, tab: { getItem: () => null, setItem: () => undefined } },
    ],
  ])("%s : aucun rechargement", async (_, options) => {
    const { language, reloads, nextRound } = device({ down: ["fr", "en"], ...options });
    void language.open(() => undefined);
    for (let round = 0; round < 5; round += 1) await nextRound();
    expect(reloads).toHaveLength(0);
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

  it("un fichier suspendu devient un échec, puis propose de recharger ; arrivé tard, il est pris", async () => {
    const { language, kept, held, lateCalls, arrive } = device({});
    await language.open(lost);
    held.add("en");
    language.change();
    await lateCalls();
    expect(askNote(language.ask())).toBe("language.failed");
    language.change();
    expect(askNote(language.ask())).toBe("language.wait");
    await lateCalls();
    expect(askNote(language.ask())).toBe("language.stuck");
    await arrive();
    expect([language.lang(), language.ask(), kept.get(KEY)]).toEqual(["en", null, "en"]);
  });

  it("la limite d'une première demande ne coupe pas la suivante", async () => {
    const { language, down, held, later } = device({ down: ["en"] });
    await language.open(lost);
    language.change();
    await quiet();
    expect(language.ask()?.status).toBe("failed");
    const limits = [...later];
    down.clear();
    held.add("en");
    language.change();
    for (const { run } of limits) run();
    expect(language.ask()?.status).toBe("waiting");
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
});

describe("la fiche fermée : la demande s'oublie", () => {
  it("pendant l'attente, la langue ne change plus, même arrivée", async () => {
    const { language, kept } = device({});
    await language.open(lost);
    language.change();
    language.forget();
    expect(language.ask()).toBeNull();
    await quiet();
    expect([language.lang(), language.ask(), kept.get(KEY)]).toEqual(["fr", null, undefined]);
  });

  it("pendant l'attente, l'échec ne s'affiche plus ensuite", async () => {
    const { language } = device({ down: ["en"] });
    await language.open(lost);
    language.change();
    language.forget();
    await quiet();
    expect(language.ask()).toBeNull();
  });

  it("puis rouverte et redemandée pendant le même chargement, elle arrive", async () => {
    const { language, loads } = device({});
    await language.open(lost);
    language.change();
    language.forget();
    language.change();
    await quiet();
    expect([language.lang(), loads]).toEqual(["en", ["fr", "en"]]);
  });

  it("après l'échec, le retour du réseau ne change plus la langue", async () => {
    const { language, down } = device({ down: ["en"] });
    await language.open(lost);
    language.change();
    await quiet();
    language.forget();
    down.clear();
    language.again();
    await quiet();
    expect([language.lang(), language.ask()]).toEqual(["fr", null]);
  });
});
