import { describe, expect, it } from "vitest";
import { ruleOf } from "./game/tokenSheet.fixture";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        existsSync: (path: URL) => boolean;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const texts = new Map<string, string>();
function textOf(file: URL): string {
  const text = texts.get(file.href) ?? disk.readFileSync(file, "utf8");
  texts.set(file.href, text);
  return text;
}

const PACKAGES = new URL("../../", import.meta.url);
const STATIC =
  /^(?:import|export)\s+(?!type\b)(?:[\w*{][^;]*?\sfrom\s+)?"((?:\.|@o27\/)[^"]+)";$/gm;

function exportsOf(root: URL): Readonly<Record<string, string>> {
  const { exports } = JSON.parse(textOf(new URL("package.json", root))) as {
    readonly exports: Readonly<Record<string, string>>;
  };
  return exports;
}

const DATA_ENTRIES = Object.values(exportsOf(new URL("data/", PACKAGES))).map((path) =>
  path.replace("./", "../../data/"),
);

function packageEntry(name: string): URL {
  const [, folder = "", inside] = name.split("/");
  const root = new URL(`${folder}/`, PACKAGES);
  const exports = exportsOf(root);
  const target = exports[inside === undefined ? "." : `./${inside}`];
  if (target === undefined) throw new Error(`entrée inconnue : ${name}`);
  return new URL(target, root);
}

function fileOf(name: string, from: URL): URL {
  if (name.startsWith("@o27/")) return packageEntry(name);
  const found = ["", ".ts", ".tsx"]
    .map((ending) => new URL(`${name}${ending}`, from))
    .find((url) => /\.\w+$/.test(url.pathname) && disk.existsSync(url));
  if (found === undefined) throw new Error(`${name} introuvable depuis ${from.pathname}`);
  return found;
}

const loaded = new Map<string, Set<string>>();
function loadedAtOnce(start: string): Set<string> {
  const known = loaded.get(start) ?? follow(start);
  loaded.set(start, known);
  return known;
}

const DATA_DOOR = "data/src/index.ts";
const LANGUAGE_TABLES = ["./i18n/fr", "./i18n/en", "./i18n/science"];
const isShaken = (name: string, from: URL): boolean =>
  from.href.endsWith(DATA_DOOR) && LANGUAGE_TABLES.includes(name);

const imports = new Map<string, readonly URL[]>();
function importsOf(file: URL): readonly URL[] {
  const known =
    imports.get(file.href) ??
    [...textOf(file).matchAll(STATIC)].flatMap(([, name]) =>
      name === undefined || isShaken(name, file) ? [] : [fileOf(name, file)],
    );
  imports.set(file.href, known);
  return known;
}

function follow(start: string): Set<string> {
  const seen = new Set<string>();
  const next = [new URL(start, import.meta.url)];
  for (let file = next.pop(); file !== undefined; file = next.pop()) {
    const path = file.href.slice(PACKAGES.href.length);
    if (seen.has(path)) continue;
    seen.add(path);
    if (!/\.tsx?$/.test(path)) continue;
    next.push(...importsOf(file));
  }
  return seen;
}

const DATA_NAMES = /^(?:import|export)\s+(?!type\b)([^;]*?)\sfrom\s+"@o27\/data";$/gm;
const LIBRARY = /^import\s+(?!type\b)[^;]*?"([^".@][^"]*)";$/gm;

function librariesAtOnce(start: string): Set<string> {
  const names = [...loadedAtOnce(start)]
    .filter((path) => /\.tsx?$/.test(path))
    .flatMap((path) => [...textOf(new URL(path, PACKAGES)).matchAll(LIBRARY)])
    .map(([, name = ""]) => name);
  return new Set(names);
}

describe("le premier chargement (F-15)", () => {
  const first = loadedAtOnce("./main.tsx");

  it("suit les imports du jeu, d'un paquet à l'autre", () => {
    for (const path of [
      "client/src/App.tsx",
      "client/src/ui/OnDemandViews.tsx",
      "client/src/ui/LazyAccountSheet.tsx",
      "client/src/ui/AccountButton.tsx",
      "client/src/theme/tokens.css",
      "core/src/index.ts",
      "data/src/i18n/fr/always.ts",
      "data/src/i18n/en/always.ts",
    ])
      expect(first, path).toContain(path);
  });

  it.each([
    "client/src/ui/AccountSheet.tsx",
    "client/src/ui/SettingsTab.tsx",
    "client/src/ui/SettingsMenu.tsx",
    "client/src/ui/ProfileTab.tsx",
    "client/src/ui/NameHead.tsx",
    "client/src/ui/NameForm.tsx",
    "client/src/ui/NameNote.tsx",
    "client/src/game/useNaming.ts",
    "client/src/game/naming.ts",
    "client/src/game/heroFacts.ts",
    "client/src/game/revealFacts.ts",
    "core/src/player-name.ts",
    "client/src/ui/PortraitCase.tsx",
    "client/src/ui/AccountFace.tsx",
    "client/src/ui/TrueCell.tsx",
    "client/src/ui/TrueCellBoard.tsx",
    "client/src/cell/draw.ts",
    "client/src/ui/Portrait.tsx",
    "client/src/ui/Portrait.css",
    "client/src/cell/portraitShape.ts",
    "client/src/game/portraitChoice.ts",
    "client/src/ui/RankingSheet.tsx",
    "client/src/ui/SeasonSheets.tsx",
    "client/src/ui/SpeciesFigures.css",
    "client/src/ui/ContestSheet.tsx",
    "client/src/ui/ContestSheet.css",
    "client/src/ui/ContestRewards.tsx",
    "client/src/ui/ContestRewards.css",
    "client/src/game/contestReward.ts",
    "client/src/ui/RankLine.tsx",
    "client/src/ui/PlayerSheet.tsx",
    "client/src/ui/PlayerFace.tsx",
    "client/src/game/playerFacts.ts",
    "client/src/ui/FriendRaidedSheet.tsx",
    "client/src/ui/FriendsTab.tsx",
    "client/src/ui/InvitedBy.tsx",
    "client/src/ui/FriendLinkSheet.tsx",
    "client/src/game/friendHost.ts",
    "client/src/ui/FriendPlaces.tsx",
    "client/src/ui/FriendQr.tsx",
    "client/src/ui/PlayerCard.tsx",
    "client/src/ui/EndFriendship.tsx",
    "client/src/ui/FriendAction.tsx",
    "client/src/ui/FriendRequests.tsx",
    "client/src/game/friendBond.ts",
    "client/src/game/useFriendBond.ts",
    "client/src/ui/CapsuleOpening.tsx",
    "client/src/game/friendsBook.ts",
    "client/src/game/friendsText.ts",
    "client/src/game/qr.ts",
    "data/src/friends-page.ts",
    "client/src/ui/ReportName.tsx",
    "client/src/ui/ReportName.css",
    "client/src/game/nameReport.ts",
    "client/src/game/reportedNames.ts",
    "data/src/name-reports.ts",
    "data/src/i18n/fr/name-reports.ts",
    "data/src/i18n/en/name-reports.ts",
    "data/src/profile-name.ts",
    "data/src/i18n/fr/profile-name.ts",
    "data/src/i18n/en/profile-name.ts",
    "data/src/i18n/fr/friends-page.ts",
    "client/src/ui/RaiderWarning.tsx",
    "client/src/ui/AccountLink.tsx",
    "client/src/ui/SettingsEntries.tsx",
    "client/src/ui/SoundPanel.tsx",
    "client/src/ui/ZoomPanel.tsx",
    "client/src/ui/NotifyPanel.tsx",
    "client/src/ui/LegalPanel.tsx",
    "client/src/ui/DeletePanel.tsx",
    "client/src/ui/UpdatesPanel.tsx",
    "client/src/game/updates.ts",
    "data/src/updates.ts",
    "data/src/i18n/fr/updates.ts",
    "data/src/i18n/en/updates.ts",
    "data/src/i18n/updates-science.ts",
    "data/src/i18n/legal.ts",
    "client/src/ui/CentrosomePanel.tsx",
    "client/src/ui/SplicePanel.tsx",
    "client/src/game/centrosome.ts",
    "client/src/game/centrosomeView.ts",
    "client/src/game/centrosomeText.ts",
    "data/src/centrosome-page.ts",
    "data/src/i18n/fr/centrosome-page.ts",
    "data/src/i18n/en/centrosome-page.ts",
    "client/src/ui/HeroNewsBand.tsx",
    "client/src/ui/HeroNewsBand.css",
    "client/src/ui/HeroPlate.tsx",
    "client/src/ui/ClosedSeason.tsx",
    "client/src/ui/ClosedSeason.css",
    "client/src/ui/ClosedSpeciesLine.tsx",
    "client/src/ui/PlateCard.tsx",
    "client/src/game/season-close.ts",
    "client/src/game/podium-poll.ts",
    "client/src/game/heroNews.ts",
    "core/src/hero-news.ts",
    "data/src/hero-news.ts",
    "data/src/i18n/fr/hero-news.ts",
    "data/src/i18n/en/hero-news.ts",
    "client/src/ui/GuideWelcomeSheet.tsx",
    "client/src/ui/GuideWelcomeSheet.css",
    "client/src/ui/Guide.tsx",
    "client/src/ui/Guide.css",
    "client/src/game/useGuide.ts",
    "client/src/game/guideLock.ts",
    "client/src/game/guideSteps.ts",
    "client/src/game/guideText.ts",
    "data/src/guide-page.ts",
    "data/src/i18n/fr/guide-page.ts",
    "data/src/i18n/en/guide-page.ts",
    "client/src/ui/TutorialGuideArt.tsx",
    "client/src/ui/TutorialGuideArt.css",
    "client/src/ui/TutorialGuideShape.css",
    "client/src/ui/Arrival.tsx",
    "client/src/ui/ArrivalFilm.tsx",
    "client/src/ui/ArrivalFilm.css",
    "client/src/game/arrivalFilm.ts",
    "client/src/game/filmPlayer.ts",
    "data/src/arrival-film.ts",
    "data/src/i18n/fr/arrival-film.ts",
    "data/src/i18n/en/arrival-film.ts",
  ])("ne porte pas %s : ces écrans viennent à leur ouverture", (path) => {
    expect(disk.existsSync(new URL(path, PACKAGES))).toBe(true);
    expect(first).not.toContain(path);
  });

  it("le déménagement passe avant toute lecture de la langue (ADR 0132)", () => {
    const boot = textOf(new URL("./main.tsx", import.meta.url));
    expect(boot.indexOf("await settleAddress(")).toBeGreaterThan(0);
    expect(boot.indexOf("deviceLanguage();")).toBeGreaterThan(boot.indexOf("await settleAddress("));
  });

  it("la langue est là avant le passage, et le passage fini avant le jeu (ADR 0237, ADR 0245)", () => {
    const boot = textOf(new URL("./main.tsx", import.meta.url));
    const steps = [
      "await language.open(",
      "await settlePassage({",
      ": createApi({",
      "createStore({",
    ];
    const places = steps.map((step) => boot.indexOf(step));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it.each(
    ["fr", "en"].flatMap((lang) => [
      `data/src/texts-${lang}.ts`,
      `data/src/i18n/${lang}.ts`,
      `data/src/i18n/science-${lang}.ts`,
      `data/src/i18n/${lang}/account.ts`,
      `data/src/i18n/${lang}/cell.ts`,
    ]),
  )("ne porte pas %s : la langue du joueur vient dans son propre fichier", (path) => {
    expect(disk.existsSync(new URL(path, PACKAGES))).toBe(true);
    expect(first).not.toContain(path);
  });

  it("aucun de ses fichiers ne demande une table de langue à @o27/data", () => {
    const asks = [...first]
      .filter((path) => /\.tsx?$/.test(path) && path !== DATA_DOOR)
      .filter((path) =>
        [...textOf(new URL(path, PACKAGES)).matchAll(DATA_NAMES)].some(([, names = ""]) =>
          /\*|\b(?:fr|en|frScience|enScience|LEXICON)\b/.test(names),
        ),
      );
    expect(asks).toEqual([]);
    expect([...'import { UNLOCKS, fr } from "@o27/data";'.matchAll(DATA_NAMES)]).toHaveLength(1);
  });

  it("le paquet de données laisse de côté ce que personne ne demande", () => {
    const { sideEffects } = JSON.parse(textOf(new URL("data/package.json", PACKAGES))) as {
      readonly sideEffects?: boolean;
    };
    expect(sideEffects).toBe(false);
  });

  it.each([
    "client/src/game/guardText.ts",
    "client/src/game/cheat-text.ts",
    "client/src/game/cheat-judge.ts",
    "client/src/game/stats-text.ts",
    "client/src/ui/StatsPanel.tsx",
    "client/src/ui/GuardStats.tsx",
    "client/src/ui/RhythmStats.tsx",
    "client/src/game/rhythm-stats.ts",
    "data/src/rhythm.ts",
    "data/src/i18n/fr/guard-rhythm.ts",
    "data/src/i18n/en/guard-rhythm.ts",
    "client/src/ui/CheatPanel.tsx",
    "client/src/game/names-text.ts",
    "client/src/ui/NamesPanel.tsx",
    "client/src/ui/NamesPanel.css",
    "data/src/i18n/fr/guard-names.ts",
    "data/src/i18n/en/guard-names.ts",
    "data/src/guard.ts",
    "data/src/i18n/fr/guard-gestures.ts",
    "data/src/i18n/en/guard-gestures.ts",
    "data/src/i18n/fr/guard-stats.ts",
    "data/src/i18n/en/guard-stats.ts",
    "data/src/i18n/fr/guard-cheat.ts",
    "data/src/i18n/en/guard-cheat.ts",
  ])("ne porte pas %s : les textes du gardien viennent avec ses écrans", (path) => {
    expect(disk.existsSync(new URL(path, PACKAGES))).toBe(true);
    expect(first).not.toContain(path);
  });

  it.each(["./main.tsx", ...DATA_ENTRIES])(
    "%s vérifie ses données par la petite écriture de zod, jamais par la complète",
    (start) => {
      expect(librariesAtOnce(start)).not.toContain("zod");
    },
  );

  it("voit les bibliothèques que le jeu importe", () => {
    const names = librariesAtOnce("./main.tsx");
    for (const name of ["react", "react-dom/client", "zod/mini"]) expect(names).toContain(name);
  });

  it("la fiche d'un joueur ne porte pas l'écran des dix places", () => {
    const sheet = loadedAtOnce("./ui/PlayerSheet.tsx");
    expect(sheet).toContain("client/src/ui/FriendAction.tsx");
    for (const path of ["ui/FriendPlaces.tsx", "ui/IconLegend.tsx", "game/friendPlaces.ts"]) {
      expect(disk.existsSync(new URL(`client/src/${path}`, PACKAGES)), path).toBe(true);
      expect(sheet).not.toContain(`client/src/${path}`);
    }
  });

  it("le classement charge la fiche d'un joueur avec lui, sans attente à son ouverture", () => {
    expect(loadedAtOnce("./ui/RankingSheet.tsx")).toContain("client/src/ui/PlayerSheet.tsx");
  });
});

describe("chaque dessin de héros charge son style avec lui, d'où qu'on l'ouvre", () => {
  const HIDDEN =
    '.essence-reveal[data-known="false"] .hero-paper img,\n.is-unknown .hero-paper img';
  const PLATE = [
    ".hero-paper",
    ".hero-frame",
    ".hero-plate-card .hero-paper",
    ".hero-plate-big .hero-paper",
    ".hero-rarity-tag",
    ".hero-lock",
    ".is-unknown .hero-rarity-tag,\n.hero-medal.is-unknown",
    HIDDEN,
  ];
  const ACTIONS = [".hero-actions", ".hero-actions .button"];

  it.each([
    ["HeroPlate", PLATE],
    ["EssenceReveal", [".hero-paper", HIDDEN]],
    ["CapsuleScene", ACTIONS],
    ["HeroFormedSheet", [...PLATE, ...ACTIONS]],
    ["HeroChests", ACTIONS],
    ["HeroDevour", ACTIONS],
    ["HeroSheetBody", ACTIONS],
    ["CapsuleOpening", [...PLATE, ...ACTIONS]],
  ])("%s", (component, selectors) => {
    const sheets = [...loadedAtOnce(`./ui/${component}.tsx`)]
      .filter((path) => path.endsWith(".css"))
      .map((path) => textOf(new URL(path, PACKAGES)));
    const missing = selectors.filter((one) => !sheets.some((css) => ruleOf(css, one) !== ""));
    expect(missing).toEqual([]);
  });
});
