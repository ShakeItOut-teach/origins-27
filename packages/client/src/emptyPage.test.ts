import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENTRY_FILE, ORIGIN, PART_FILE, code, createDevice, cut, page } from "./emptyPage.fixture";
import {
  EMPTY_PAGE_SETUP,
  emptyPageLook,
  emptyPageScript,
  stylesOf,
  withEmptyPage,
} from "./emptyPagePlugin";
import { EMPTY_PAGE_MARKS_KEY, EMPTY_PAGE_RELOADED_KEY } from "./game/emptyPageKeys";
import { translate } from "./game/text";
import { withPreload } from "./languagePreload";

const { quietSeconds, renewMs } = EMPTY_PAGE_SETUP;
const SHOWN = ["empty-page"];
const wordsIn = (lang: "fr" | "en") => [
  translate(lang, "late.title"),
  translate(lang, "late.text"),
  translate(lang, "action.retry"),
];

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("un script du jeu n'arrive pas, la page est vide (F-05)", () => {
  it("la page se recharge une seule fois, puis le message et « Réessayer »", async () => {
    const { visit } = createDevice();
    const first = visit();
    await first.lostFile();
    expect([first.seen.reloads, first.shown()]).toEqual([1, []]);
    const second = visit();
    await second.lostFile();
    expect([second.seen.reloads, second.shown()]).toEqual([0, SHOWN]);
    expect(second.texts()).toEqual(wordsIn("fr"));
    expect(second.button()?.isFocused).toBe(true);
    const third = visit();
    await third.brokenCode();
    expect([third.seen.reloads, third.shown()]).toEqual([0, SHOWN]);
  });

  it("deux erreurs à la suite ne rechargent qu'une fois", async () => {
    const { visit } = createDevice();
    const opened = visit();
    await Promise.all([opened.lostFile(), opened.brokenCode(), opened.brokenCode()]);
    expect(opened.seen.reloads).toBe(1);
  });

  it("le jeu ouvert efface la marque : la panne d'un autre jour a droit à sa relance", async () => {
    const { device, visit } = createDevice();
    await visit().lostFile();
    const healed = visit();
    healed.open();
    await healed.wait(1000);
    expect(device.tab.kept.get(EMPTY_PAGE_RELOADED_KEY)).toBe("");
    const later = visit();
    await later.lostFile();
    expect(later.seen.reloads).toBe(1);
  });

  it.each(["refused", "forgetful"] as const)(
    "mémoire de l'onglet « %s » : aucune relance, le message tout de suite",
    async (mode) => {
      const { device, visit } = createDevice();
      device.tab.mode = mode;
      for (const opened of [visit(), visit()]) {
        await opened.lostFile();
        expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
      }
    },
  );

  it("mémoire de l'onglet abîmée : aucune relance, puis effacée à la prochaine ouverture", async () => {
    const { device, visit } = createDevice();
    device.tab.kept.set(EMPTY_PAGE_RELOADED_KEY, "\u0000{abîmé");
    const opened = visit();
    await opened.lostFile();
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
    opened.open();
    await opened.wait(1000);
    expect(device.tab.kept.get(EMPTY_PAGE_RELOADED_KEY)).toBe("");
  });

  it("tout le stockage refusé : le message, dans la langue de l'appareil", async () => {
    const { device, visit } = createDevice();
    device.tab.mode = "refused";
    device.storage.mode = "refused";
    device.languages = ["en-US"];
    const opened = visit();
    await opened.lostFile();
    expect(opened.texts()).toEqual(wordsIn("en"));
  });

  it.each([
    ["coupé", cut],
    ["en panne", () => Promise.resolve(new Response("", { status: 503 }))],
  ])(
    "site %s, rien en réserve : le message, sans recharger vers une page morte",
    async (_, site) => {
      const { device, visit } = createDevice();
      device.site = site;
      const opened = visit();
      await opened.lostFile();
      expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
    },
  );

  it("site coupé, la page est en réserve : elle se recharge depuis l'appareil", async () => {
    const { device, visit } = createDevice();
    device.site = cut;
    device.reserve.files.set("/", page());
    const opened = visit();
    await opened.lostFile();
    expect(opened.seen.reloads).toBe(1);
  });
});

describe("ce qui n'est pas une page vide ne déclenche rien", () => {
  it("la page déjà remplie : ni relance ni message, même après une erreur", async () => {
    const { visit } = createDevice();
    const opened = visit();
    opened.open();
    await opened.lostFile();
    await opened.brokenCode();
    await opened.wait(60_000);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, ["main"]]);
  });

  it("le jeu ouvert puis démonté par une erreur ne se recharge plus en boucle", async () => {
    const { visit } = createDevice();
    const opened = visit();
    opened.open();
    await opened.wait(1000);
    opened.close();
    await opened.brokenCode();
    await opened.wait(60_000);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, []]);
  });

  it.each([
    ["et reste", 500, ["main"]],
    ["puis se démonte", 2000, []],
  ])("le jeu arrive pendant la question au site %s : pas de relance", async (_, ms, left) => {
    const { device, visit } = createDevice();
    device.site = () =>
      new Promise((resolve) => {
        setTimeout(() => {
          resolve(page());
        }, ms);
      });
    const opened = visit();
    await opened.lostFile();
    opened.open();
    if (left.length === 0) {
      await opened.wait(1000);
      opened.close();
    }
    await opened.wait(ms);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, left]);
  });

  it("l'erreur d'une extension du navigateur est laissée de côté", async () => {
    const { visit } = createDevice();
    const opened = visit();
    await opened.lostFile("chrome-extension://abc/ajout.js");
    await opened.brokenCode("");
    for (const reason of [null, "refus", new Error("ailleurs"), { stack: 3 }])
      await opened.rejected(reason);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, []]);
  });

  it("une promesse du jeu refusée au démarrage compte", async () => {
    const { visit } = createDevice();
    const opened = visit();
    await opened.rejected({ stack: `Error\n at ${ENTRY_FILE}:1:2` });
    expect(opened.seen.reloads).toBe(1);
  });
});

describe("l'attente", () => {
  it("rien n'arrive plus : le message après le délai, pas avant", async () => {
    const { visit } = createDevice();
    const opened = visit();
    await opened.wait((quietSeconds - 1) * 1000);
    expect(opened.shown()).toEqual([]);
    await opened.wait(1000);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
  });

  it("une arrivée lente mais saine n'est jamais annoncée en panne", async () => {
    const { visit } = createDevice();
    const opened = visit();
    for (let file = 1; file <= 12; file += 1) {
      await opened.wait((quietSeconds - 2) * 1000);
      opened.seen.arrived = file;
    }
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, []]);
  });

  it("le jeu qui arrive derrière le message garde sa place", async () => {
    const { device, visit } = createDevice();
    const opened = visit();
    await opened.wait(quietSeconds * 1000);
    opened.open();
    await opened.wait(60_000);
    expect(opened.shown()).toEqual(["main"]);
    expect(device.storage.kept.get(EMPTY_PAGE_MARKS_KEY)).toBe("m");
  });
});

describe("la langue du message", () => {
  it.each([
    ["fr", null, ["fr-CA", "en"]],
    ["en", null, ["en-US", "fr"]],
    ["en", null, []],
    ["en", "en", ["fr-FR"]],
    ["fr", "fr", ["en-GB"]],
    ["fr", "abîmé", ["fr-FR"]],
  ] as const)("%s : choix gardé %s, appareil en %j", async (lang, kept, languages) => {
    const { device, visit } = createDevice();
    device.languages = languages;
    if (kept !== null) device.storage.kept.set("o27.langue", kept);
    const opened = visit();
    await opened.wait(quietSeconds * 1000);
    expect(opened.texts()).toEqual(wordsIn(lang));
    expect(opened.html.lang).toBe(lang);
  });
});

describe("« Réessayer »", () => {
  const stuck = async (device: ReturnType<typeof createDevice>) => {
    const opened = device.visit();
    await opened.wait(quietSeconds * 1000);
    return opened;
  };
  const press = async (opened: Awaited<ReturnType<typeof stuck>>) => {
    opened.button()?.click();
    await opened.wait(600);
  };
  const textOf = (file: Response | undefined) => file?.clone().text();

  it("remplace les fichiers abîmés, laisse le reste, puis recharge", async () => {
    const made = createDevice();
    const { files } = made.device.reserve;
    files.set(ENTRY_FILE, code("abî"));
    files.set(`${ORIGIN}/icons/icon.svg`, code("icône"));
    made.device.storage.kept.set("o27.session.v1", "la session");
    const opened = await stuck(made);
    await press(opened);
    expect(opened.seen.reloads).toBe(1);
    expect(await textOf(files.get(ENTRY_FILE))).toBe("neuf");
    expect(await textOf(files.get(PART_FILE))).toBe("neuf");
    expect(await textOf(files.get(`${ORIGIN}/icons/icon.svg`))).toBe("icône");
    expect(made.device.storage.kept.get("o27.session.v1")).toBe("la session");
    expect(made.device.caches).toEqual(["no-store", "reload", "reload", "reload"]);
  });

  it("hors ligne, page absente de la réserve : rien n'est touché, le message reste", async () => {
    const made = createDevice();
    made.device.site = cut;
    made.device.reserve.files.set(ENTRY_FILE, code("gardé"));
    const opened = await stuck(made);
    await press(opened);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
    expect(opened.texts()).toEqual(wordsIn("fr"));
    expect(await textOf(made.device.reserve.files.get(ENTRY_FILE))).toBe("gardé");
    expect(made.device.asked).toEqual(["/"]);
  });

  it("hors ligne, page en réserve : elle se recharge, la réserve reste entière", async () => {
    const made = createDevice();
    made.device.site = cut;
    made.device.reserve.files.set("/", page()).set(ENTRY_FILE, code("gardé"));
    const opened = await stuck(made);
    await press(opened);
    expect(opened.seen.reloads).toBe(1);
    expect(await textOf(made.device.reserve.files.get(ENTRY_FILE))).toBe("gardé");
  });

  it.each([
    ["coupé", cut],
    ["en 404", () => Promise.resolve(new Response("absent", { status: 404 }))],
    ["remplacé par la page du jeu", () => Promise.resolve(page())],
    ["vide", () => Promise.resolve(code(""))],
  ])("un fichier %s pendant la réparation : l'ancien revient en réserve", async (_, answer) => {
    const made = createDevice();
    made.device.reserve.files.set(ENTRY_FILE, code("gardé"));
    made.device.files.set(ENTRY_FILE, answer);
    const opened = await stuck(made);
    await press(opened);
    expect(await textOf(made.device.reserve.files.get(ENTRY_FILE))).toBe("gardé");
    expect(opened.seen.reloads).toBe(1);
  });

  it("dit « Un instant… », n'entend pas un second toucher, et revient si la page ne part pas", async () => {
    const made = createDevice();
    const opened = await stuck(made);
    opened.button()?.click();
    opened.button()?.click();
    expect(opened.button()?.textContent).toBe(translate("fr", "late.wait"));
    expect(opened.button()?.getAttribute("aria-disabled")).toBe("true");
    await opened.wait(renewMs);
    expect(opened.seen.reloads).toBe(1);
    expect(opened.texts()).toEqual(wordsIn("fr"));
    expect(opened.button()?.getAttribute("aria-disabled")).toBeNull();
  });

  it("le jeu arrive pendant la réparation : la page ne se recharge pas", async () => {
    const opened = await stuck(createDevice());
    opened.button()?.click();
    opened.open();
    await opened.wait(renewMs);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, ["main"]]);
  });
});

describe("ce qui se compte (C-17)", () => {
  it("une marque par relance et par message, au plus cent, rien d'autre", async () => {
    const { device, visit } = createDevice();
    await visit().lostFile();
    await visit().lostFile();
    expect(device.storage.kept.get(EMPTY_PAGE_MARKS_KEY)).toBe("rm");
    device.storage.kept.set(EMPTY_PAGE_MARKS_KEY, "m".repeat(100));
    await visit().lostFile();
    expect(device.storage.kept.get(EMPTY_PAGE_MARKS_KEY)).toHaveLength(100);
  });
});

describe("la page construite", () => {
  const css =
    ":root{--night:#000;--panel:var(--night);--gap:4px}body{color:var(--night)}" +
    ".crash{gap:var(--gap);background:var(--panel)}.crash.crash-wait{z-index:auto}" +
    ".crash-title{margin:0}.crash-text{margin:0}.button{border:0}.button{border:1px}";

  it("le message porte les couleurs des jetons, sans attendre les feuilles de style", () => {
    expect(emptyPageLook(css)).toBe(
      "body{color:#000}.crash{gap:4px;background:#000}.crash-title{margin:0}.crash-text{margin:0}.button{border:0}",
    );
  });

  it("un style ou un jeton disparu arrête la construction", () => {
    expect(() => emptyPageLook(css.replace(".crash-text", ".autre"))).toThrow(".crash-text");
    expect(() => emptyPageLook(css.replace("--gap:4px", ""))).toThrow("--gap");
  });

  it("ne lit que les feuilles que la page cite", () => {
    const bundle = {
      a: { type: "asset", fileName: "assets/a.css", source: "a{}" },
      b: { type: "asset", fileName: "assets/b.css", source: new TextEncoder().encode("b{}") },
      c: { type: "asset", fileName: "assets/c.css", source: "c{}" },
    };
    expect(stylesOf("/assets/a.css /assets/b.css", bundle)).toBe("a{}\nb{}");
  });

  it("le secours passe avant tout ce qu'il surveille", () => {
    const files = { fr: "/assets/texts-fr-1.js", en: "/assets/texts-en-1.js" };
    const entry =
      '<script type="module" src="/a.js"></script><link rel="stylesheet" href="/a.css">';
    const built = withPreload(withEmptyPage(entry, emptyPageScript(), "a{}"), files);
    const places = [
      "<script data-empty-page>",
      "<script data-language>",
      '<script type="module"',
      '<link rel="stylesheet" href',
    ].map((one) => built.indexOf(one));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(() => withEmptyPage("<head></head>", "", "")).toThrow("introuvable");
  });
});
