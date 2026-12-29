import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BAR,
  ENTRY_FILE,
  LOOK_FILE,
  ORIGIN,
  PANEL,
  PART_FILE,
  after,
  code,
  createDevice,
  cut,
  mute,
  page,
} from "./emptyPage.fixture";
import {
  EMPTY_PAGE_SETUP,
  emptyPageLook,
  emptyPageScript,
  stylesOf,
  withEmptyPage,
} from "./emptyPagePlugin";
import { EMPTY_PAGE_MARKS_KEY, EMPTY_PAGE_RELOADED_KEY } from "./game/emptyPageKeys";
import { friendsText } from "./game/friendsText";
import { translate } from "./game/text";
import { withPreload } from "./languagePreload";

const { quietSeconds, answerMs, renewMs, waitMs } = EMPTY_PAGE_SETUP;
const SHOWN = ["empty-page"];
const WAIT = ["empty-page-wait"];
const MOVE = "#demenagement=un-code";
const broken = () => Promise.resolve(new Response("", { status: 503 }));
const wordsIn = (lang: "fr" | "en") => [
  translate(lang, "late.title"),
  translate(lang, "late.text"),
  translate(lang, "action.retry"),
];
const crashIn = (lang: "fr" | "en") => [
  translate(lang, "crash.title"),
  translate(lang, "crash.text"),
  translate(lang, "action.reload"),
];
const textOf = (file: Response | undefined) => file?.clone().text();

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
    ["en panne", broken],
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

  it("site en panne (503), la page est en réserve : le message, sans recharger", async () => {
    const { device, visit } = createDevice();
    device.site = broken;
    device.reserve.files.set("/", page()).set(ENTRY_FILE, code("gardé"));
    const opened = visit();
    await opened.lostFile();
    opened.button()?.click();
    await opened.wait(600);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
    expect(await textOf(device.reserve.files.get(ENTRY_FILE))).toBe("gardé");
  });

  it("un fichier tronqué en réserve est redemandé avant la relance", async () => {
    const { device, visit } = createDevice();
    device.reserve.files.set(ENTRY_FILE, code("abî")).set(PART_FILE, code("gardé"));
    const opened = visit();
    await opened.brokenCode(ENTRY_FILE);
    expect(opened.seen.reloads).toBe(1);
    expect(await textOf(device.reserve.files.get(ENTRY_FILE))).toBe("neuf");
    expect(await textOf(device.reserve.files.get(PART_FILE))).toBe("gardé");
    expect(device.asked).toEqual(["/", ENTRY_FILE]);
  });

  it("hors ligne, un fichier tronqué n'est pas redemandé : la page en réserve se recharge", async () => {
    const { device, visit } = createDevice();
    device.site = cut;
    device.reserve.files.set("/", page()).set(ENTRY_FILE, code("abî"));
    const opened = visit();
    await opened.brokenCode(ENTRY_FILE);
    expect([opened.seen.reloads, device.asked]).toEqual([1, ["/"]]);
  });

  it("le code plante deux fois : le message ne parle pas de la connexion", async () => {
    for (const crash of ["brokenCode", "rejected"] as const) {
      const { visit } = createDevice();
      const play = async (opened: ReturnType<typeof visit>) =>
        crash === "brokenCode"
          ? opened.brokenCode()
          : opened.rejected({ stack: `Error\n at ${ENTRY_FILE}:1:2` });
      await play(visit());
      const second = visit();
      await play(second);
      expect(second.texts()).toEqual(crashIn("fr"));
      second.button()?.click();
      expect(second.button()?.textContent).toBe(`${translate("fr", "action.reload")}…`);
    }
  });
});

describe("la question au site", () => {
  it("elle dure : l'attente se dit, puis la relance", async () => {
    const { device, visit } = createDevice();
    device.site = after(5000, page);
    const opened = visit();
    await opened.lostFile();
    await opened.wait(waitMs - 1);
    expect(opened.shown()).toEqual([]);
    await opened.wait(1);
    expect([opened.shown(), opened.texts()]).toEqual([WAIT, [translate("fr", "late.wait")]]);
    await opened.wait(5000 - waitMs);
    expect([opened.seen.reloads, opened.shown()]).toEqual([1, WAIT]);
    expect(device.storage.kept.get(EMPTY_PAGE_MARKS_KEY)).toBe("r");
  });

  it("le site se tait : elle s'arrête à son plafond, puis le message", async () => {
    const { device, visit } = createDevice();
    device.site = mute;
    const opened = visit();
    await opened.lostFile();
    await opened.wait(answerMs - 1);
    expect(opened.shown()).toEqual(WAIT);
    await opened.wait(1);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, SHOWN]);
    expect(opened.button()?.isFocused).toBe(true);
  });

  it("le silence d'avant ne coupe pas la question ni la réparation en cours", async () => {
    const { device, visit } = createDevice();
    device.site = after(answerMs - 1, page);
    device.files.set(
      ENTRY_FILE,
      after(answerMs - 1, () => code("neuf")),
    );
    const opened = visit();
    await opened.wait((quietSeconds - 1) * 1000);
    await opened.brokenCode(ENTRY_FILE);
    await opened.wait(2 * answerMs - 3);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, WAIT]);
    await opened.wait(1);
    expect(opened.seen.reloads).toBe(1);
  });

  it("la page ne part pas après la relance : le message finit par le dire", async () => {
    const opened = createDevice().visit();
    await opened.lostFile();
    await opened.lostFile();
    await opened.wait(waitMs);
    expect([opened.seen.reloads, opened.shown()]).toEqual([1, WAIT]);
    await opened.wait(quietSeconds * 1000);
    expect([opened.seen.reloads, opened.shown()]).toEqual([1, SHOWN]);
  });

  it("le jeu arrive derrière l'attente : il garde sa place, sans relance", async () => {
    const { device, visit } = createDevice();
    device.site = after(5000, page);
    const opened = visit();
    await opened.lostFile();
    await opened.wait(waitMs);
    opened.open();
    await opened.wait(60_000);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, ["main"]]);
  });
});

describe("le fragment effacé par le jeu revient avant de recharger", () => {
  it.each([
    ["relance automatique", MOVE, MOVE],
    ["« Réessayer »", MOVE, MOVE],
    ["relance automatique", "", ""],
    ["« Réessayer »", "", ""],
  ])("%s, adresse ouverte avec « %s »", async (way, hash, wanted) => {
    const { device, visit } = createDevice();
    device.address = new URL(`/?ami=abc${hash}`, ORIGIN);
    device.site = after(500, page);
    const opened = visit();
    device.address.hash = "";
    if (way === "relance automatique") await opened.lostFile();
    else {
      await opened.wait(quietSeconds * 1000);
      opened.button()?.click();
    }
    await opened.wait(600);
    expect(opened.seen.reloads).toBe(1);
    expect(device.address.href).toBe(`${ORIGIN}/?ami=abc${wanted}`);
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
    for (const from of ["chrome-extension://abc/ajout.js", "chrome-extension://abc/assets/a.js"]) {
      await opened.lostFile(from);
      await opened.brokenCode(from);
      await opened.rejected({ stack: `Error\n at ${from}:1:2` });
    }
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

  it("le jeu attend sa langue : le secours se tait", async () => {
    const { device, visit } = createDevice();
    const opened = visit();
    opened.waitForLanguage();
    await opened.wait(60_000);
    expect([opened.seen.reloads, opened.shown()]).toEqual([0, []]);
    expect(device.storage.kept.size).toBe(0);
  });

  it("il ne manque qu'une feuille de style : une relance, puis le message", async () => {
    const { visit } = createDevice();
    const first = visit();
    first.seen.files.add(ENTRY_FILE).add(PART_FILE);
    await first.wait(quietSeconds * 1000);
    expect([first.seen.reloads, first.shown()]).toEqual([1, []]);
    const second = visit();
    second.seen.files.add(ENTRY_FILE).add(PART_FILE);
    await second.wait(quietSeconds * 1000);
    expect([second.seen.reloads, second.shown()]).toEqual([0, SHOWN]);
  });

  it("il ne manque qu'une feuille, le site tarde : rien ne la libère avant la relance", async () => {
    const { device, visit } = createDevice();
    device.site = after(5000, page);
    const opened = visit();
    opened.seen.files.add(ENTRY_FILE).add(PART_FILE);
    await opened.wait(quietSeconds * 1000 + 4000);
    expect([opened.shown(), opened.sheets[0].media]).toEqual([[], "all"]);
    await opened.wait(1000);
    expect(opened.seen.reloads).toBe(1);
  });

  it("le message n'attend pas une feuille en retard, qui s'applique en arrivant", async () => {
    const opened = createDevice().visit();
    await opened.wait(quietSeconds * 1000);
    const [late, ready] = opened.sheets;
    expect([late.media, ready.media]).toEqual(["print", "all"]);
    late.heard.get("load")?.({});
    expect(late.media).toBe("all");
  });

  it("le message peint la barre du navigateur, et le jeu qui arrive retrouve la sienne", async () => {
    const { device, visit } = createDevice();
    device.site = mute;
    const opened = visit();
    await opened.lostFile();
    expect(opened.bar.content).toBe(BAR);
    await opened.wait(waitMs);
    expect([opened.shown(), opened.bar.content]).toEqual([WAIT, PANEL]);
    await opened.wait(answerMs);
    expect([opened.shown(), opened.bar.content]).toEqual([SHOWN, PANEL]);
    opened.open();
    await opened.wait(0);
    expect(opened.bar.content).toBe(BAR);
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

  it("dit « Réessayer… », n'entend pas un second toucher, et revient si la page ne part pas", async () => {
    const made = createDevice();
    const opened = await stuck(made);
    opened.button()?.click();
    opened.button()?.click();
    expect(opened.button()?.textContent).toBe(friendsText("fr", "friends.retry.wait"));
    expect(opened.button()?.getAttribute("aria-disabled")).toBe("true");
    await opened.wait(renewMs);
    expect(opened.seen.reloads).toBe(1);
    expect(opened.texts()).toEqual(wordsIn("fr"));
    expect(opened.button()?.getAttribute("aria-disabled")).toBeNull();
  });

  it("la page fermée pendant la réparation : les anciens fichiers sont encore en réserve", async () => {
    const made = createDevice();
    made.device.reserve.files.set(ENTRY_FILE, code("gardé"));
    made.device.files.set(ENTRY_FILE, mute);
    await press(await stuck(made));
    expect(await textOf(made.device.reserve.files.get(ENTRY_FILE))).toBe("gardé");
  });

  it("un fichier muet pendant la réparation : coupé au plafond, l'ancien reste", async () => {
    const made = createDevice();
    made.device.reserve.files.set(ENTRY_FILE, code("gardé"));
    made.device.files.set(ENTRY_FILE, mute);
    const opened = await stuck(made);
    await press(opened);
    await opened.wait(renewMs - 1);
    expect(opened.seen.reloads).toBe(0);
    await opened.wait(1);
    expect(opened.seen.reloads).toBe(1);
    expect(await textOf(made.device.reserve.files.get(ENTRY_FILE))).toBe("gardé");
  });

  it("petit réseau : la réparation continue tant que des fichiers arrivent", async () => {
    const made = createDevice();
    const slowly = (ms: number) => after(ms, () => code("neuf"));
    made.device.reserve.files.set(ENTRY_FILE, code("abî"));
    made.device.files
      .set(PART_FILE, slowly(20_000))
      .set(LOOK_FILE, slowly(20_000))
      .set(ENTRY_FILE, slowly(40_000));
    const opened = await stuck(made);
    await press(opened);
    await opened.wait(35_000);
    expect(opened.seen.reloads).toBe(0);
    await opened.wait(6000);
    expect(opened.seen.reloads).toBe(1);
    expect(await textOf(made.device.reserve.files.get(ENTRY_FILE))).toBe("neuf");
  });

  it("rien n'a échoué : « Réessayer » ne redemande que le fichier qui manque", async () => {
    const made = createDevice();
    const opened = await stuck(made);
    opened.seen.files.add(PART_FILE).add(LOOK_FILE);
    await press(opened);
    expect(made.device.asked).toEqual(["/", ENTRY_FILE]);
  });

  it("un fichier a échoué : « Réessayer » redemande tout, même ce qui est arrivé", async () => {
    const made = createDevice();
    made.device.tab.mode = "refused";
    const opened = made.visit();
    opened.seen.files.add(ENTRY_FILE).add(PART_FILE).add(LOOK_FILE);
    await opened.lostFile();
    await press(opened);
    expect(made.device.asked).toEqual(["/", ENTRY_FILE, PART_FILE, LOOK_FILE]);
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
    ":root{--night:#000;--panel:var(--night);--gap:4px}body{margin:0;background-color:var(--night)}" +
    ".crash{gap:var(--gap);z-index:9;background:var(--panel)}.crash.crash-wait{z-index:auto}" +
    ".crash-title{margin:0}.crash-text{margin:0;font-style:italic}.button{border:0}.button{border:1px}";

  it("le message porte les couleurs des jetons, et rien que ce qui sert sans les feuilles", () => {
    expect(emptyPageLook(css)).toBe(
      "body{background-color:#000}.crash{gap:4px;background:#000}.crash-title{margin:0}.crash-text{margin:0}.button{border:0}",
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
