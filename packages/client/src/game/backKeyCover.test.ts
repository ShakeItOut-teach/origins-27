import { describe, expect, it } from "vitest";

const files = import.meta.glob<string>(["../**/*.ts", "../**/*.tsx", "!../**/*.test.*"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const OPENS =
  /"Escape"|role=(?:"|\{)[^>\n]*(?:dialog|menu)"|aria-expanded=|button-danger|className="veil/;
const LEAVES =
  /useBackKey\(|useBackTrail\(|holdBack\(|holdDialog\(|useLegend\(|<(?:Dialog|PopMenu|PassageFrame)\b/;

const ELSEWHERE: Readonly<Record<string, string>> = {
  "game/buttonKind.ts": "le nom d'un bouton, rien ne s'ouvre",
  "game/calmMoment.ts": "lit ce qui est ouvert",
  "game/screenBusy.ts": "lit ce qui est ouvert",
  "game/tutorialMarks.ts": "lit ce qui est ouvert",
  "game/tutorialReveal.ts": "lit ce qui est ouvert",
  "game/infoRail.ts": "les touches de ui/InfoRail.tsx",
  "game/nucleusMenu.ts": "les touches de ui/PopMenu.tsx",
  "game/slideHeld.ts": "les touches de ui/SlideSea.tsx",
  "ui/AddressWait.tsx": "une attente sans bouton, avant que le retour ne soit écouté",
  "ui/DescentPart.tsx": "la question de ui/MigrateSheet.tsx, qui la ferme",
  "ui/HeroDevour.tsx": "la question de ui/HeroSheet.tsx, qui la ferme",
  "ui/IconLegend.tsx": "le « ? » de game/useLegend.ts",
  "ui/HelpFold.tsx": "un repli dans la page, pas une fenêtre",
  "ui/TournamentMeetings.tsx": "un repli dans la page, pas une fenêtre",
};

const RED = /button-danger|pillButton\("danger"|kind: "danger"/;
const CANCELS = /useBackKey\(|<PassageFrame\b/;
const ASKED_BY: Readonly<Record<string, string>> = {
  "../ui/DescentPart.tsx": "../ui/MigrateSheet.tsx",
  "../ui/HeroDevour.tsx": "../ui/HeroSheet.tsx",
};

const uncovered = (sources: Readonly<Record<string, string>>): readonly string[] =>
  Object.entries(sources)
    .filter(([, text]) => OPENS.test(text) && !LEAVES.test(text))
    .map(([path]) => path.replace(/^\.\.\//, "").replace(/^\.\//, "game/"));

describe("tout ce qui s'ouvre se ferme par le retour du téléphone (ADR 0269)", () => {
  it("chaque fichier qui ouvre quelque chose passe par l'endroit commun, ou dit qui le ferme", () => {
    expect(Object.keys(files).length).toBeGreaterThan(500);
    expect([...uncovered(files)].sort()).toEqual(Object.keys(ELSEWHERE).sort());
  });

  it("une fenêtre nouvelle faite à la main est vue", () => {
    for (const text of [
      '<div role="dialog" aria-modal>',
      '<div role={isAlert ? "alertdialog" : "dialog"}>',
      '<div className="veil veil-bottom">',
      "<button aria-expanded={open}>",
      'if (event.key === "Escape") onClose();',
      '<button className="button button-danger">',
    ]) {
      expect(uncovered({ "../ui/Neuve.tsx": text }), text).toEqual(["ui/Neuve.tsx"]);
      expect(uncovered({ "../ui/Neuve.tsx": `useBackKey(onClose);${text}` })).toEqual([]);
    }
  });

  it("une question rouge a sa propre fermeture, même dans une fiche déjà couverte", () => {
    const red = Object.entries(files).filter(
      ([path, text]) => path !== "./buttonKind.ts" && RED.test(text),
    );
    const closes = ([path]: readonly [string, string]): boolean =>
      CANCELS.test(files[ASKED_BY[path] ?? path] ?? "");
    expect(red.length).toBeGreaterThan(5);
    expect(red.filter((one) => !closes(one)).map(([path]) => path)).toEqual([]);
  });

  it("seuls game/backKey.ts et la page de secours touchent à l'historique du navigateur", () => {
    const touching = Object.entries(files)
      .filter(([, text]) => /history\.(?:pushState|replaceState|back|forward|go)\(/.test(text))
      .map(([path]) => path);
    expect(touching.sort()).toEqual(["../emptyPage.ts", "./backKey.ts"]);
    expect(files["../emptyPage.ts"]).toContain("history.replaceState(history.state, ");
  });
});
