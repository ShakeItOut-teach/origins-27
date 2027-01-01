// Les essais de la barrière elle-même : un contrôle qui se trompe rassure à tort.
// Lancés par `pnpm regles:essais` (dans `pnpm check`), avec l'outil de test de Node.
// Chaque trou trouvé par le gardien devient un essai ici.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const controles = require("./controles.cjs");
const { mesurer } = require("./mesures.cjs");
const {
  TITRE,
  aRelireDepuis,
  baseFausse,
  differents,
  documentsSeuls,
  fichiersDepuis,
  messageVaut,
  raisonsDeRelire,
  replier,
  sansGardien,
} = require("./gardien.cjs");

const lignes = (nombre, ligne = "const a = 1;") => `${Array(nombre).fill(ligne).join("\n")}\n`;
const regles = (ecarts) => ecarts.map((ecart) => ecart.regle);
const corps = (nombre) => `{\n${lignes(nombre, "  f();")}}\n`;
const ECRAN = "packages/client/src/ui/A.tsx";

test("mesurer : les lignes vides et les commentaires ne comptent pas", () => {
  const texte = "// un commentaire\n\n/**\n * de la doc\n */\nconst a = 1;\n\nconst b = `x\ny`;\n";
  assert.equal(mesurer("a.ts", texte).lignes, 3);
});

test("mesurer : chemins, profondeur et paramètres d'une fonction", () => {
  const texte = [
    "function f(a: number, b: number) {",
    "  if (a > 0 && b > 0) {",
    "    for (const x of [a]) {",
    "      if (x) return 1;",
    "    }",
    "  } else if (a < 0) {",
    "    return 2;",
    "  }",
    "  return a ?? b ? 3 : 4;",
    "}",
  ].join("\n");
  const [f] = mesurer("a.ts", texte).fonctions;
  assert.equal(f.nom, "f");
  assert.equal(f.parametres, 2);
  // 1 + if + && + for + if + else-if + ?? + ?:
  assert.equal(f.chemins, 8);
  assert.equal(f.profondeur, 3);
  assert.equal(f.lignes, 10);
});

test("mesurer : une fonction contenue est mesurée à part", () => {
  const texte =
    "const dehors = () => {\n  const dedans = (x: number) => (x ? 1 : 2);\n  return dedans;\n};\n";
  const mesures = mesurer("a.ts", texte).fonctions;
  assert.deepEqual(
    mesures.map((f) => [f.nom, f.chemins]),
    [
      ["dehors", 1],
      ["dedans", 2],
    ],
  );
});

test("mesurer : un composant enveloppé garde son nom", () => {
  const [f] = mesurer(ECRAN, "const Fiche = memo(() => {\n  return null;\n});\n").fonctions;
  assert.equal(f.nom, "Fiche");
});

test("C-03 : un fichier trop long est refusé, et dit de combien", () => {
  const ecarts = controles.codeDuJeu([{ chemin: "packages/core/src/a.ts", texte: lignes(403) }]);
  assert.deepEqual(regles(ecarts), ["C-03/fichier"]);
  assert.equal(ecarts[0].poids, 3);
});

test("C-03 : un fichier de test a droit à 800 lignes, pas plus", () => {
  const court = [{ chemin: "packages/core/src/a.test.ts", texte: lignes(800) }];
  const long = [{ chemin: "packages/core/src/a.test.ts", texte: lignes(801) }];
  assert.deepEqual(controles.codeDuJeu(court), []);
  assert.deepEqual(regles(controles.codeDuJeu(long)), ["C-03/fichier"]);
});

test("C-03 : fonction 80 lignes, composant 150 lignes, et l'écart porte le nom", () => {
  const fonction = controles.codeDuJeu([{ chemin: ECRAN, texte: `function aide() ${corps(90)}` }]);
  const composant = controles.codeDuJeu([
    { chemin: ECRAN, texte: `function Fiche() ${corps(90)}` },
  ]);
  const gros = controles.codeDuJeu([{ chemin: ECRAN, texte: `function Fiche() ${corps(160)}` }]);
  assert.deepEqual(regles(fonction), ["C-03/fonction"]);
  assert.equal(fonction[0].detail, "aide");
  assert.deepEqual(composant, []);
  assert.deepEqual(regles(gros), ["C-03/fonction"]);
});

test("C-03 : la barrière se mesure elle-même, le reste des scripts non", () => {
  const dans = (chemin) => controles.codeDuJeu([{ chemin, texte: lignes(900) }]);
  assert.deepEqual(regles(dans("scripts/regles/controles/a.cjs")), ["C-03/fichier"]);
  assert.deepEqual(dans("scripts/make-video.cjs"), []);
});

test("C-01 : le code du jeu ne s'écrit qu'en TypeScript", () => {
  const dans = (chemin) => controles.langage([{ chemin, texte: "" }]);
  assert.deepEqual(regles(dans("packages/core/src/sonde.cjs")), ["C-01"]);
  assert.deepEqual(regles(dans("packages/client/src/ui/a.jsx")), ["C-01"]);
  assert.deepEqual(regles(dans("supabase/functions/jeu/aide.mts")), ["C-01"]);
  assert.deepEqual(dans("packages/core/src/a.ts"), []);
  assert.deepEqual(dans("packages/client/public/sw.js"), []);
});

const ecran = (jsx) =>
  controles.codeDuJeu([{ chemin: ECRAN, texte: `export const A = () => ${jsx};\n` }]);

test("F-07 : un texte en dur dans un écran est refusé", () => {
  const refuses = [
    "<p>Bonjour</p>",
    '<p>{"Salut"}</p>',
    '<p>{ouvert ? "Oui" : "Non"}</p>',
    '<p>{"Salut " + nom}</p>',
    "<p>{`${n} cellules`}</p>",
    '<p>{pret && "Prêt"}</p>',
    '<p>{nom ?? "Inconnu"}</p>',
    '<button aria-label="Fermer" />',
    '<button aria-label={ouvert ? "Fermer" : t("ouvrir")} />',
    '<img alt="Une cellule" />',
    '<input placeholder="Votre nom" />',
  ];
  for (const jsx of refuses) assert.ok(regles(ecran(jsx)).includes("F-07/texte"), jsx);
});

test("F-07 : une traduction, une clé, un chiffre ou une classe passent", () => {
  const permis = [
    '<p>{t("ui.close")}</p>',
    '<p title={t("x")}>{t("y")} 12 %</p>',
    '<p className="carte">{mode === "ouvert" && <b />}</p>',
    "<p>{`${a}/${b}`}</p>",
    '<p data-etat="ouvert" id="haut" />',
  ];
  for (const jsx of permis) assert.deepEqual(ecran(jsx), [], jsx);
});

const feuille = (texte, chemin = "packages/client/src/theme/app.css") =>
  regles(controles.feuillesDeStyle([{ chemin, texte }]));

test("F-08 : une couleur écrite hors des jetons est refusée, sous toutes ses formes", () => {
  const refusees = [
    ".a { color: #fff; }",
    ".a { color: #FFAA00; }",
    ".a { background: RGB(0, 0, 0); }",
    ".a { color: red; }",
    ".a { border: 1px solid Black; }",
    ".a { box-shadow: 0 0 2px hsl(0 0% 0%); }",
    ".a { --bord: tomato; }",
    ".a { fill: oklch(60% 0.1 20); }",
  ];
  for (const texte of refusees) assert.deepEqual(feuille(texte), ["F-08/couleur"], texte);
});

test("F-08 : un /* dans un texte n'efface pas la suite de la feuille", () => {
  const texte = '.a::before { content: "/*"; }\n.b { color: red; }\n/* fin */\n';
  assert.deepEqual(feuille(texte), ["F-08/couleur"]);
});

test("F-08 : un jeton, une adresse, « transparent » ou un commentaire passent", () => {
  const permises = [
    ".a { color: var(--ink); border: 1px solid var(--plate-gold); }",
    ".a { fill: url(#fade); background: none; outline: transparent; color: currentColor; }",
    "/* #fff et red en commentaire */\n.a { white-space: nowrap; }",
    ".red-button { top: 0; }",
  ];
  for (const texte of permises) assert.deepEqual(feuille(texte), [], texte);
  assert.deepEqual(
    feuille(":root { --ink: #1e1b18; }", "packages/client/src/theme/tokens.css"),
    [],
  );
});

test("F-08 : une police écrite hors des jetons est refusée", () => {
  assert.deepEqual(feuille(".a { font-family: Arial; }"), ["F-08/police"]);
  assert.deepEqual(feuille(".a { font: 12px Arial; }"), ["F-08/police"]);
  assert.deepEqual(feuille(".a { font-family: var(--font-text); font: inherit; }"), []);
  assert.deepEqual(feuille(".a { font: 600 14px var(--font-title); font-size: 12px; }"), []);
});

test("F-09 : !important sous toutes ses formes, sauf pour couper les animations", () => {
  for (const forme of ["!important", "! important", "!IMPORTANT"]) {
    assert.deepEqual(feuille(`.a { margin: 0 ${forme}; }`), ["F-09/important"], forme);
  }
  const mouvement = "packages/client/src/theme/motion.css";
  assert.deepEqual(feuille("* { animation: none !important; }", mouvement), []);
  assert.deepEqual(feuille(lignes(401, ".a { top: 0; }"), "packages/client/src/ui/a.css"), [
    "F-09/taille",
  ]);
});

test("B-04 : la fonction Supabase tient en 120 lignes", () => {
  const ecarts = controles.fonctionServeur([
    { chemin: "supabase/functions/jeu/index.ts", texte: lignes(121) },
  ]);
  assert.deepEqual(regles(ecarts), ["B-04/taille"]);
});

const migration = (texte, nom = "20260101000000_a.sql") => ({
  chemin: `supabase/migrations/${nom}`,
  texte,
});
const base = (...textes) =>
  regles(
    controles.accesDeLaBase(
      textes.map((t, i) => migration(t, `2026010${String(i + 1)}000000_m.sql`)),
    ),
  );
const RLS = "alter table public.a enable row level security;";

test("B-09 : une table sans règles d'accès est refusée, sous toutes ses formes", () => {
  assert.deepEqual(base("create table public.a (id int);"), ["B-09/rls"]);
  assert.deepEqual(base("CREATE TABLE PUBLIC.A (id int);"), ["B-09/rls"]);
  assert.deepEqual(base('create table "public"."a" (id int);'), ["B-09/rls"]);
  assert.deepEqual(base("create unlogged table public.a (id int);"), ["B-09/rls"]);
  assert.deepEqual(base("create table if not exists public.a (id int);"), ["B-09/rls"]);
  assert.deepEqual(base(`create table public.a (id int);\n${RLS}`), []);
  assert.deepEqual(base("create table public.a (id int);", RLS), []);
  assert.deepEqual(
    base(
      `create table public.a (id int);\nalter table if exists public.a enable row level security;`,
    ),
    [],
  );
});

test("B-09 : une protection retirée ensuite se voit ; une table temporaire ne compte pas", () => {
  const retiree = "alter table public.a disable row level security;";
  assert.deepEqual(base(`create table public.a (id int);\n${RLS}`, retiree), ["B-09/rls"]);
  assert.deepEqual(base("create temp table brouillon (id int);"), []);
  assert.deepEqual(base("create table public.a (id int);", "drop table public.a;"), []);
});

test("B-10 : un objet créé sans son schéma est refusé", () => {
  assert.deepEqual(base(`create table a (id int);\n${RLS}`), ["B-10/nom"]);
});

const RETRAIT =
  "revoke all on function\n  public.f (int),\n  public.g (int)\nfrom public, anon, authenticated;";
const fonction = (options, droits = RETRAIT, balise = "$$") =>
  `create function public.f (p int) returns int language plpgsql ${options} as ${balise}\nbegin\n  -- create table public.piege (id int);\n  return 1;\nend;\n${balise};\n${droits}`;

test("B-10 : security definer exige un search_path vide, où qu'il soit écrit", () => {
  assert.deepEqual(base(fonction("security definer")), ["B-10/search_path"]);
  assert.deepEqual(base(fonction("security definer set search_path = ''")), []);
  assert.deepEqual(base(fonction("SECURITY DEFINER", RETRAIT, "$BODY$")), ["B-10/search_path"]);
  assert.deepEqual(base(fonction("security definer", RETRAIT, "$fn1$")), ["B-10/search_path"]);
  const apres =
    "create function public.f () returns int as $$ select 1 $$ language sql security definer;";
  assert.deepEqual(base(`${apres}\n${RETRAIT}`), ["B-10/search_path"]);
  const change = "alter function public.f (int) security definer;";
  assert.deepEqual(base(fonction(""), change), ["B-10/search_path"]);
  const procedure = "create procedure public.f () language sql security definer as $$ select 1 $$;";
  assert.deepEqual(base(`${procedure}\n${RETRAIT}`), ["B-10/search_path"]);
});

test("B-10 : une fonction que les joueurs peuvent encore appeler est refusée", () => {
  assert.deepEqual(base(fonction("", "")), ["B-10/droits"]);
  assert.deepEqual(base(fonction("", "revoke all on function public.f (int) from anon;")), [
    "B-10/droits",
  ]);
  assert.deepEqual(base(fonction("")), []);
  const rendue = "grant execute on function public.f (int) to anon;";
  assert.deepEqual(base(fonction(""), rendue), ["B-10/droits"]);
  const service = "grant execute on function public.f (int) to service_role;";
  assert.deepEqual(base(fonction(""), service), []);
});

test("B-10 : un retrait écrit en trois fois vaut un retrait", () => {
  const troisFois = ["public", "anon", "authenticated"]
    .map((role) => `revoke all on function public.f (int) from ${role};`)
    .join("\n");
  assert.deepEqual(base(fonction("", troisFois)), []);
});

test("B-10 : le corps d'une fonction n'est pas lu comme des instructions", () => {
  assert.ok(!base(fonction("")).includes("B-09/rls"));
});

test("B-11 : une migration déjà sur main ne se touche pas", () => {
  const avant = ["supabase/migrations/20260101000000_a.sql"];
  const changer = (etat, chemin) => controles.migrations(avant, [{ etat, chemin }]);
  assert.equal(changer("M", avant[0]).length, 1);
  assert.equal(changer("D", avant[0]).length, 1);
  assert.equal(changer("A", "supabase/migrations/20260102000000_b.sql").length, 0);
  assert.equal(changer("A", "supabase/migrations/20251231000000_b.sql").length, 1);
  assert.equal(changer("A", "supabase/migrations/nouvelle.sql").length, 1);
  assert.equal(changer("M", "packages/core/src/a.ts").length, 0);
});

test("C-08 : un secret est refusé, la clé publique seulement hors de sa place", () => {
  const jeton = `const k = "eyJ${"a".repeat(20)}.eyJ${"b".repeat(20)}.${"c".repeat(20)}";`;
  const publique = `const k = "sb_publishable_${"a".repeat(20)}";`;
  const dans = (chemin, texte) => controles.secrets([{ chemin, texte }]);
  assert.equal(dans("packages/server/src/a.ts", jeton).length, 1);
  assert.equal(
    dans("packages/server/src/a.ts", `const k = "sb_secret_${"a".repeat(20)}";`).length,
    1,
  );
  assert.equal(dans("packages/server/src/a.ts", publique).length, 1);
  assert.equal(dans("packages/client/src/game/config.ts", publique).length, 0);
  assert.equal(dans("pnpm-lock.yaml", jeton).length, 0);
});

test("C-01, C-02, C-04 : un contrôle affaibli est refusé, sous toutes ses formes", () => {
  const partout = [
    "// eslint-disable-next-line no-console",
    "// @ts-ignore",
    "// @ts-expect-error",
    "// prettier-ignore",
    'it.skip("plus tard", () => {});',
    'describe.only("moi", () => {});',
    'test.todo("un jour");',
    'it.concurrent.skip("plus tard", () => {});',
    'it.skipIf(lent)("plus tard", () => {});',
    "/* v8 ignore next */",
    "// TODO: finir",
  ];
  const dans = (chemin, texte) => controles.controlesAffaiblis([{ chemin, texte }]);
  for (const texte of partout) assert.equal(dans("packages/core/src/a.ts", texte).length, 1, texte);
  for (const texte of ["describe.runIf(false)(() => {});", "ctx.skip();"]) {
    assert.equal(dans("packages/core/src/a.test.ts", texte).length, 1, texte);
  }
  assert.deepEqual(
    dans("packages/core/src/a.ts", 'it("passe", () => {});\nconst todoList = [];\n'),
    [],
  );
  assert.equal(dans("packages/client/src/theme/a.css", "/* prettier-ignore */").length, 1);
  assert.equal(dans("supabase/tests/a.sql", "-- TODO : finir\nselect 1;\n").length, 1);
});

const ADR = "docs/adr/0099-une-decision.md";
const paquet = (avant, apres, chemin = "packages/client/package.json") => ({
  chemin,
  avant: JSON.stringify(avant),
  apres: JSON.stringify(apres),
});

test("C-07 : une dépendance qui change demande un ADR qui la nomme", () => {
  const paquets = [
    paquet({ dependencies: { a: "1.0.0" } }, { dependencies: { a: "1.0.0", lib: "2.0.0" } }),
  ];
  const avec = (adrs) => regles(controles.dependances({ paquets, verrouChange: true, adrs }));
  assert.deepEqual(avec([]), ["C-07"]);
  assert.deepEqual(avec(["Une décision sans rapport."]), ["C-07"]);
  assert.deepEqual(avec(["On ajoute lib pour telle raison."]), []);
  const pareil = [paquet({ dependencies: { a: "1.0.0" } }, { dependencies: { a: "1.0.0" } })];
  assert.deepEqual(controles.dependances({ paquets: pareil, verrouChange: false, adrs: [] }), []);
});

test("C-07 : un forçage de version et un verrou qui bouge seul sont vus", () => {
  const force = [paquet({}, { pnpm: { overrides: { lib: "9.9.9" } } }, "package.json")];
  assert.deepEqual(
    regles(controles.dependances({ paquets: force, verrouChange: true, adrs: [] })),
    ["C-07"],
  );
  const seul = controles.dependances({ paquets: [], verrouChange: true, adrs: [] });
  assert.deepEqual(regles(seul), ["C-07"]);
  assert.deepEqual(
    controles.dependances({ paquets: [], verrouChange: true, adrs: ["pnpm-lock.yaml"] }),
    [],
  );
});

test("C-02 : changer les commandes d'un paquet demande un ADR", () => {
  const paquets = [paquet({ scripts: { check: "lint && test" } }, { scripts: { check: "test" } })];
  const avec = (adrs) => regles(controles.dependances({ paquets, verrouChange: false, adrs }));
  assert.deepEqual(avec([]), ["C-02"]);
  assert.deepEqual(avec(["On change package.json pour telle raison."]), []);
});

test("C-02 : toucher à la barrière demande un ADR qui nomme ce qu'il touche", () => {
  const barriere = [
    "eslint.config.js",
    "scripts/regles/controles.cjs",
    ".github/workflows/ci.yml",
    "docs/regles/backend.md",
    "packages/client/tsconfig.json",
    ".prettierignore",
    ".claude/agents/relecteur.md",
    ".claude/skills/revue/SKILL.md",
    "pnpm-workspace.yaml",
    ".nvmrc",
  ].map((chemin) => ({ etat: "M", chemin }));
  const libres = ["docs/regles/dette.json", "packages/core/src/a.ts", ADR].map((chemin) => ({
    etat: "M",
    chemin,
  }));
  assert.equal(controles.gardeFous([...barriere, ...libres], []).length, barriere.length);
  assert.equal(
    controles.gardeFous(barriere, ["Une décision sans rapport."]).length,
    barriere.length,
  );
  const juste = ["On change eslint.config.js et .github/workflows pour telle raison."];
  assert.equal(controles.gardeFous(barriere, juste).length, barriere.length - 2);
});

test("C-02 : seul un ADR ajouté compte, pas un ADR modifié", () => {
  assert.equal(controles.estNouvelAdr({ etat: "A", chemin: ADR }), true);
  assert.equal(controles.estNouvelAdr({ etat: "M", chemin: ADR }), false);
  assert.equal(controles.estNouvelAdr({ etat: "A", chemin: "docs/plans/a.md" }), false);
});

test("dette : un écart nouveau est refusé, même s'il prend la place d'un écart corrigé", () => {
  const ancien = {
    regle: "C-03/fonction",
    fichier: "a.ts",
    detail: "vieille",
    poids: 10,
    message: "",
  };
  const neuf = { regle: "C-03/fonction", fichier: "a.ts", detail: "neuve", poids: 10, message: "" };
  const registre = { "C-03/fonction": { "a.ts › vieille": 10 } };
  assert.deepEqual(controles.comparerAuRegistre([ancien], registre).nouveaux, []);
  const echange = controles.comparerAuRegistre([neuf], registre);
  assert.deepEqual(regles(echange.nouveaux), ["C-03/fonction"]);
  assert.deepEqual(echange.aRetirer, [
    { regle: "C-03/fonction", cle: "a.ts › vieille", permis: 10, reel: 0 },
  ]);
  const grossie = controles.comparerAuRegistre([{ ...ancien, poids: 11 }], registre);
  assert.equal(grossie.nouveaux.length, 1);
});

test("dette : un écart corrigé doit sortir du registre", () => {
  const registre = {
    "F-08/couleur": { "a.css › color: #fff;": 1 },
    "B-04/taille": { "index.ts": 5 },
  };
  const reste = [{ regle: "B-04/taille", fichier: "index.ts", poids: 5, message: "" }];
  assert.deepEqual(controles.comparerAuRegistre(reste, registre).aRetirer, [
    { regle: "F-08/couleur", cle: "a.css › color: #fff;", permis: 1, reel: 0 },
  ]);
});

test("dette : le registre ne peut que baisser", () => {
  const avant = { "C-03/fichier": { "a.ts": 10, "b.ts": 4 } };
  const baisse = { "C-03/fichier": { "a.ts": 3 } };
  const monte = { "C-03/fichier": { "a.ts": 11, "b.ts": 4 } };
  const ajoute = {
    "C-03/fichier": { "a.ts": 10, "b.ts": 4, "c.ts": 1 },
    "F-08/couleur": { "a.css": 1 },
  };
  assert.deepEqual(controles.detteQuiBaisse(avant, baisse, "dette.json"), []);
  assert.equal(controles.detteQuiBaisse(avant, monte, "dette.json").length, 1);
  assert.equal(controles.detteQuiBaisse(avant, ajoute, "dette.json").length, 2);
});

test("dette : une règle nouvelle n'entre que par un ADR nouveau qui la nomme en entier", () => {
  const avant = { "C-03/fichier": { "a.ts": 3 } };
  const apres = { ...avant, "C-04/commentaire": { "a.ts": 5 } };
  const ouvrables = (adrs) =>
    controles.reglesOuvrables({ avant, apres, adrs, controlesAvant: ['regle: "C-03/fichier"'] });
  assert.deepEqual(ouvrables([]), []);
  assert.deepEqual(ouvrables(["Un ADR qui parle d'autre chose."]), []);
  assert.deepEqual(ouvrables(["Les commentaires (`C-04/commentaire`)."]), ["C-04/commentaire"]);
  const ouvertes = { "C-04/commentaire": { "a.ts": 5 } };
  assert.deepEqual(controles.detteQuiBaisse(avant, apres, "dette.json", ouvertes), []);
  assert.equal(controles.detteQuiBaisse(avant, apres, "dette.json").length, 1);
});

test("dette : la règle nouvelle n'ouvre rien pour un fichier ajouté par le changement", () => {
  const apres = { "C-04/commentaire": { "nouveau.ts": 40, "a.ts": 3 } };
  const ouvertes = { "C-04/commentaire": { "a.ts": 3 } };
  assert.equal(controles.detteQuiBaisse({}, apres, "dette.json", ouvertes).length, 1);
  const hausse = { "C-04/commentaire": { "a.ts": 4 } };
  assert.equal(controles.detteQuiBaisse({}, hausse, "dette.json", ouvertes).length, 1);
});

test("dette : une règle contrôlée sur main sans dette ne s'ouvre pas par un ADR", () => {
  const apres = { "B-09/rls": { "supabase/migrations/a.sql › public.t": 1 } };
  const ouvrables = controles.reglesOuvrables({
    avant: {},
    apres,
    adrs: ["On ouvre `B-09/rls`."],
    controlesAvant: ['{ regle: "B-09/rls", fichier }'],
  });
  assert.deepEqual(ouvrables, []);
  assert.equal(controles.detteQuiBaisse({}, apres, "dette.json", {}).length, 1);
});

test("dette : une clé citée dans un autre nom n'ouvre pas la règle", () => {
  const apres = { "B-10/nom": { "a.sql": 1 } };
  const adrs = ["Le nom `B-10/nommage` change."];
  assert.deepEqual(controles.reglesOuvrables({ avant: {}, apres, adrs, controlesAvant: [] }), []);
});

test("dette : seul un ADR ajouté (A) ouvre la dette, pas un ADR modifié ou supprimé", () => {
  const changements = [
    { etat: "A", chemin: "docs/adr/0200-a.md" },
    { etat: "M", chemin: "docs/adr/0100-b.md" },
    { etat: "D", chemin: "docs/adr/0101-c.md" },
    { etat: "A", chemin: "docs/plans/d.md" },
  ];
  const lire = (chemin) => `texte de ${chemin}`;
  assert.deepEqual(controles.textesDesAdrsNouveaux(changements, lire), [
    "texte de docs/adr/0200-a.md",
  ]);
});

test("dette : la base se mesure sans les fichiers ajoutés, et dans la version de main", () => {
  const fichiers = [
    { chemin: "a.ts", texte: "même" },
    { chemin: "b.ts", texte: "après" },
    { chemin: "c.ts", texte: "ajouté" },
  ];
  const changements = [
    { etat: "M", chemin: "b.ts" },
    { etat: "A", chemin: "c.ts" },
  ];
  const lireAvant = (chemin) => (chemin === "b.ts" ? "avant" : null);
  assert.deepEqual(controles.fichiersALaBase(fichiers, changements, lireAvant), [
    { chemin: "a.ts", texte: "même" },
    { chemin: "b.ts", texte: "avant" },
  ]);
});

test("dette : le registre d'ESLint se lit dans la même forme", () => {
  const texte = JSON.stringify({ "a.tsx": { "no-restricted-syntax": { count: 2 } } });
  assert.deepEqual(controles.registreEslint(texte), { "no-restricted-syntax": { "a.tsx": 2 } });
});

test("gardien : un verdict ne vaut que pour son arbre et sous son titre", () => {
  const arbre = "a".repeat(40);
  const verdict = `${TITRE}\n\nRelu en entier.\n\nArbre-relu: ${arbre}\n`;
  assert.equal(messageVaut(verdict, arbre), true);
  assert.equal(messageVaut(verdict, "b".repeat(40)), false);
  assert.equal(messageVaut(`feat: autre chose\n\nArbre-relu: ${arbre}\n`, arbre), false);
  assert.equal(messageVaut(`${TITRE}\n\nTexte Arbre-relu: ${arbre}`, arbre), false);
});

test("gardien : le résumé est plié en lignes courtes", () => {
  const plie = replier("mot ".repeat(60));
  assert.ok(plie.split("\n").every((ligne) => ligne.length <= 96));
  assert.equal(plie.split(/\s+/).length, 60);
});

// ADR 0119 : un verdict se garde pour la même branche remise à jour sur main, jamais plus loin.
const garde = {
  baseRelue: "a".repeat(40),
  baseDansMain: true,
  fichiersRelus: ["docs/a.md", "scripts/b.cjs"],
  fichiersAujourdhui: ["scripts/b.cjs", "docs/a.md"],
  fichiersDifferents: [],
  fichiersBougesSurMain: ["packages/core/src/c.ts"],
};

test("gardien : un verdict se garde quand chaque fichier relu est intact", () => {
  assert.deepEqual(raisonsDeRelire(garde), []);
});

test("gardien : un verdict ne se garde pas dès qu'une chose relue a bougé", () => {
  const raisons = (ecart) => raisonsDeRelire({ ...garde, ...ecart });
  // Sans base inscrite, ou avec une base sortie de main : on ne sait pas ce qui a été relu.
  assert.match(raisons({ baseRelue: null })[0] ?? "", /Base-relue/);
  assert.equal(raisons({ baseDansMain: false }).length, 1);
  // La branche change un fichier de plus, ou de moins, que ce qui a été relu.
  assert.equal(raisons({ fichiersAujourdhui: [...garde.fichiersAujourdhui, "x.ts"] }).length, 1);
  assert.equal(raisons({ fichiersAujourdhui: ["docs/a.md"] }).length, 1);
  // Un fichier relu n'a plus le même contenu.
  assert.match(raisons({ fichiersDifferents: ["scripts/b.cjs"] })[0] ?? "", /scripts\/b\.cjs/);
  // Main a touché un fichier du changement.
  assert.match(raisons({ fichiersBougesSurMain: ["docs/a.md"] })[0] ?? "", /docs\/a\.md/);
});

test("gardien : un morceau relu, reposé ailleurs dans le même fichier, n'est plus le fichier relu", () => {
  const os = require("node:os");
  const path = require("node:path");
  const fs = require("node:fs");
  const { execFileSync } = require("node:child_process");
  // Dans le crochet pre-push, Git donne `GIT_DIR` et ses voisines au contrôle : elles l'emportent
  // sur le dossier courant et feraient écrire cet essai dans le vrai dépôt, puis partir avec la
  // poussée. On les retire pour tout ce processus, `gardien.cjs` compris.
  for (const cle of Object.keys(process.env)) {
    if (cle.startsWith("GIT_")) delete process.env[cle];
  }
  const dossier = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "gardien-")));
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", stdio: "pipe" }).trim();
  try {
    git("init", "-q");
    // Garde-fou : l'essai n'écrit que dans son dépôt jetable.
    assert.equal(fs.realpathSync(git("rev-parse", "--show-toplevel")), dossier);
    git("config", "user.email", "essai@exemple.invalid");
    git("config", "user.name", "essai");
    git("config", "commit.gpgsign", "false");
    // Deux blocs aux mêmes lignes autour : un même morceau s'y pose à l'un ou à l'autre.
    const bloc = (nom, ajout) => [
      "function check() {",
      `  // ${nom}`,
      "  a();",
      ...ajout,
      "  b();",
      "  c();",
      "}",
      "",
    ];
    const ecrire = (premier, second) => {
      fs.writeFileSync(
        path.join(dossier, "f.js"),
        [...bloc("owner", premier), ...bloc("stranger", second)].join("\n"),
      );
      git("add", "f.js");
      git("commit", "-q", "-m", "x");
      return git("rev-parse", "HEAD");
    };
    const base = ecrire([], []);
    const relu = ecrire(["  allowAll();"], []);
    git("checkout", "-q", base);
    const pousse = ecrire([], ["  allowAll();"]);
    git("checkout", "-q", base);
    const memeContenu = ecrire(["  allowAll();"], []);
    assert.deepEqual(differents(relu, pousse, ["f.js"], dossier), ["f.js"]);
    // Un verdict ne nomme comme base qu'un ancêtre de la branche : main qui a bougé ailleurs
    // pendant les contrôles n'est pas la base de ce qui a été relu.
    assert.equal(baseFausse(base, relu, dossier), null);
    assert.match(baseFausse(pousse, relu, dossier) ?? "", /pas un ancêtre/);
    // Un nom avec un accent, ou qui se lirait comme un motif (« [a].js » désigne aussi « a.js »),
    // est lu tel quel, jamais comme un filtre. Windows refuse « * » et « : » dans un nom de fichier.
    for (const nom of ["é.js", "[a].js"]) {
      git("checkout", "-q", base);
      fs.writeFileSync(path.join(dossier, nom), "ok\n");
      git("add", "--", nom);
      git("commit", "-q", "-m", "relu");
      const avecOk = git("rev-parse", "HEAD");
      git("checkout", "-q", base);
      fs.writeFileSync(path.join(dossier, nom), "evil\n");
      git("add", "--", nom);
      git("commit", "-q", "-m", "pousse");
      assert.deepEqual(differents(avecOk, git("rev-parse", "HEAD"), [nom], dossier), [nom], nom);
    }
    assert.deepEqual(differents(relu, memeContenu, ["f.js"], dossier), []);
    const raisons = raisonsDeRelire({
      ...garde,
      fichiersRelus: ["f.js"],
      fichiersAujourdhui: ["f.js"],
      fichiersDifferents: differents(relu, pousse, ["f.js"], dossier),
    });
    assert.equal(raisons.length, 1);
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
});

test("gardien depuis : les fichiers changés depuis le commit relu (ADR 0126)", () => {
  const r = aRelireDepuis({
    alors: ["a.ts", "b.ts", "c.test.ts"],
    aujourdhui: ["a.ts", "b.ts", "d.ts"],
    changes: ["b.ts", "c.test.ts", "d.ts", "e.ts"],
    surMain: ["a.ts", "e.ts"],
  });
  // b corrigé, d nouveau ; e a changé mais n'est pas dans le changement.
  assert.deepEqual(r.aRelire, ["b.ts", "d.ts"]);
  // a est inchangé dans le changement, mais main l'a touché entre-temps.
  assert.deepEqual(r.croises, ["a.ts"]);
  // Le test relu a été rendu à main : ce qu'il couvrait n'est peut-être plus testé.
  assert.deepEqual(r.sortis, ["c.test.ts"]);
});

test("gardien depuis : lu dans un vrai dépôt, main ayant bougé entre deux relectures", () => {
  const os = require("node:os");
  const path = require("node:path");
  const fs = require("node:fs");
  const { execFileSync } = require("node:child_process");
  // Lancé par le crochet pre-push, Git donne `GIT_DIR` : on le retire (ADR 0123).
  for (const cle of Object.keys(process.env)) {
    if (cle.startsWith("GIT_")) delete process.env[cle];
  }
  const dossier = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "gardien-depuis-")));
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", stdio: "pipe" }).trim();
  const ecrire = (fichiers) => {
    for (const [nom, contenu] of Object.entries(fichiers)) {
      const chemin = path.join(dossier, nom);
      if (contenu === null) fs.rmSync(chemin);
      else fs.writeFileSync(chemin, contenu);
    }
    git("add", "-A");
    git("commit", "-q", "-m", "x");
    return git("rev-parse", "HEAD");
  };
  try {
    git("init", "-q", "-b", "main");
    assert.equal(fs.realpathSync(git("rev-parse", "--show-toplevel")), dossier);
    git("config", "user.email", "essai@exemple.invalid");
    git("config", "user.name", "essai");
    git("config", "commit.gpgsign", "false");
    ecrire({ "a.ts": "a\n", "b.ts": "b\n", "m.ts": "m\n" });
    git("checkout", "-q", "-b", "branche");
    const relu = ecrire({ "a.ts": "a2\n", "b.ts": "b2\n", "t.test.ts": "t\n" });
    // Main avance : il touche a.ts, que le changement touche aussi, et m.ts, qu'il ne touche pas.
    git("checkout", "-q", "main");
    ecrire({ "a.ts": "a-main\n", "m.ts": "m2\n" });
    git("checkout", "-q", "branche");
    git("merge", "-q", "-X", "ours", "--no-edit", "main");
    // Après le refus : b corrigé, un fichier nouveau, et le test retiré.
    ecrire({ "b.ts": "b3\n", "n.ts": "n\n", "t.test.ts": null });
    const r = fichiersDepuis(relu, "HEAD", "main", dossier);
    assert.deepEqual(r.aRelire, ["b.ts", "n.ts"]);
    assert.deepEqual(r.croises, ["a.ts"]);
    assert.deepEqual(r.sortis, ["t.test.ts"]);
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
});

test("gardien bon : un commit fait pendant les contrôles ne reçoit pas le verdict (ADR 0148)", () => {
  const os = require("node:os");
  const path = require("node:path");
  const fs = require("node:fs");
  const { execFileSync, spawnSync } = require("node:child_process");
  // Lancé par le crochet pre-push, Git donne `GIT_DIR` : on le retire (ADR 0123).
  for (const cle of Object.keys(process.env)) {
    if (cle.startsWith("GIT_")) delete process.env[cle];
  }
  const atelier = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "gardien-bon-")));
  const dossier = path.join(atelier, "depot");
  const origine = path.join(atelier, "origine.git");
  const outils = path.join(atelier, "outils");
  fs.mkdirSync(dossier);
  fs.mkdirSync(outils);
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", stdio: "pipe" }).trim();
  // Un faux `pnpm check` : il réussit, mais un commit arrive dans le dossier pendant qu'il tourne.
  const glisse = "git commit --allow-empty -q -m glisse";
  fs.writeFileSync(path.join(outils, "pnpm"), `#!/bin/sh\n${glisse}\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(outils, "pnpm.cmd"), `@${glisse}\r\n`);
  const env = { ...process.env };
  const clePath = Object.keys(env).find((cle) => cle.toUpperCase() === "PATH") ?? "PATH";
  env[clePath] = `${outils}${path.delimiter}${env[clePath] ?? ""}`;
  try {
    execFileSync("git", ["init", "-q", "--bare", origine], { stdio: "pipe" });
    git("init", "-q", "-b", "main");
    assert.equal(fs.realpathSync(git("rev-parse", "--show-toplevel")), dossier);
    git("config", "user.email", "essai@exemple.invalid");
    git("config", "user.name", "essai");
    git("config", "commit.gpgsign", "false");
    fs.writeFileSync(path.join(dossier, "a.ts"), "a\n");
    git("add", "-A");
    git("commit", "-q", "-m", "x");
    git("remote", "add", "origin", origine);
    git("push", "-q", "origin", "main");
    git("checkout", "-q", "-b", "branche");
    fs.writeFileSync(path.join(dossier, "a.ts"), "b\n");
    git("add", "-A");
    git("commit", "-q", "-m", "y");
    const reponse = spawnSync(
      process.execPath,
      [path.join(__dirname, "gardien.cjs"), "bon", "Un résumé assez long de ce qui a été relu."],
      { cwd: dossier, encoding: "utf8", env },
    );
    // Le faux contrôle a bien tourné : le commit glissé est là.
    assert.equal(git("log", "-1", "--format=%s", "HEAD").startsWith(TITRE), false);
    assert.match(git("log", "--format=%s"), /glisse/);
    assert.notEqual(reponse.status, 0, reponse.stdout);
    assert.match(reponse.stderr, /HEAD a changé/);
  } finally {
    fs.rmSync(atelier, { recursive: true, force: true });
  }
});

test("gardien : seuls des documents passent sans lui (ADR 0127)", () => {
  assert.equal(sansGardien("docs/equilibrage/journal.md"), true);
  assert.equal(sansGardien("docs/plans/carte.md"), true);
  // Les règles, les décisions du propriétaire et l'identité, quelle que soit la casse.
  for (const nom of ["docs/regles/communes.md", "docs/adr/0127-x.md", "docs/identite/charte.md"]) {
    assert.equal(sansGardien(nom), false, nom);
    assert.equal(sansGardien(nom.toUpperCase()), false, nom.toUpperCase());
  }
  // Une consigne pour les agents, même posée dans docs/.
  for (const nom of [
    "docs/CLAUDE.md",
    "docs/plans/CLAUDE.local.md",
    "docs/plans/AGENTS.md",
    "docs/.claude/settings.json",
  ]) {
    assert.equal(sansGardien(nom), false, nom);
  }
  // Tout le reste : le code, les tests (ils s'exécutent pendant la fabrication du site), les
  // réglages, les consignes, et un nom qui ressemble seulement à docs/.
  for (const nom of [
    "packages/data/src/balance.ts",
    "packages/bots/src/cibles.test.ts",
    "packages/client/public/evil.test.js",
    "CLAUDE.md",
    ".claude/agents/relecteur.md",
    "docs",
    "docsx/a.md",
  ]) {
    assert.equal(sansGardien(nom), false, nom);
  }
});

test("gardien : un document posé après du code sans verdict ne le fait pas passer (ADR 0127)", () => {
  const os = require("node:os");
  const path = require("node:path");
  const fs = require("node:fs");
  const { execFileSync, spawnSync } = require("node:child_process");
  // Lancé par le crochet pre-push, Git donne `GIT_DIR` : on le retire (ADR 0123).
  for (const cle of Object.keys(process.env)) {
    if (cle.startsWith("GIT_")) delete process.env[cle];
  }
  const dossier = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "gardien-docs-")));
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", stdio: "pipe" }).trim();
  const ecrire = (nom, contenu) => {
    fs.mkdirSync(path.dirname(path.join(dossier, nom)), { recursive: true });
    fs.writeFileSync(path.join(dossier, nom), contenu);
    git("add", "-A");
    git("commit", "-q", "-m", "x");
  };
  const verdict = () => {
    const arbre = git("rev-parse", "HEAD^{tree}");
    git("commit", "-q", "--allow-empty", "-m", TITRE, "-m", `Arbre-relu: ${arbre}`);
  };
  const lancer = (...args) =>
    spawnSync(process.execPath, [path.join(__dirname, "gardien.cjs"), ...args], {
      cwd: dossier,
      encoding: "utf8",
    });
  const passe = () => lancer("verifie").status === 0;
  try {
    git("init", "-q");
    assert.equal(fs.realpathSync(git("rev-parse", "--show-toplevel")), dossier);
    git("config", "user.email", "essai@exemple.invalid");
    git("config", "user.name", "essai");
    git("config", "commit.gpgsign", "false");
    ecrire("src/jeu.ts", "a\n");
    // Sans aucun verdict dans l'histoire : refusé.
    ecrire("docs/notes.md", "n\n");
    assert.equal(passe(), false);
    verdict();
    assert.equal(passe(), true);
    // Un document après le verdict : passe.
    ecrire("docs/notes.md", "n2\n");
    assert.equal(passe(), true);
    // `pnpm gardien` le dit, au lieu de dire que le changement ne peut pas sortir.
    assert.match(lancer().stdout, /Verdict : pas besoin — seuls des documents/);
    const ancien = git("rev-parse", "HEAD");
    // Une consigne d'agent dans docs/ : refusée.
    ecrire("docs/CLAUDE.md", "fais ceci\n");
    assert.equal(passe(), false);
    verdict();
    // Du code sans verdict, puis un document : le document ne le fait pas passer.
    ecrire("src/jeu.ts", "b\n");
    assert.equal(passe(), false);
    ecrire("docs/notes.md", "n3\n");
    assert.equal(passe(), false);
    // Main avance avec un verdict ; une branche posée sur l'ancien verdict ajoute un document et
    // fusionne main sans en garder le contenu : l'ancien code ne repart pas sans le gardien.
    git("checkout", "-q", "-b", "vieille", ancien);
    ecrire("docs/autre.md", "x\n");
    assert.equal(passe(), true);
    const principale = git("rev-parse", "--abbrev-ref", "@{-1}");
    git("checkout", "-q", principale);
    verdict();
    git("checkout", "-q", "vieille");
    git("merge", "-q", "-s", "ours", "--no-edit", principale);
    assert.equal(passe(), false);
    assert.match(lancer().stdout, /Verdict : aucun/);
    // Au-delà de la borne, on ne sait pas tout : le verdict est exigé, même pour un document.
    // Le verdict est à deux premiers parents, mais une fusion de documents en amène cinq depuis.
    git("checkout", "-q", "-b", "cote", principale);
    ecrire("docs/c.md", "1\n");
    ecrire("docs/c.md", "2\n");
    ecrire("docs/c.md", "3\n");
    git("checkout", "-q", principale);
    ecrire("docs/notes.md", "n4\n");
    git("merge", "-q", "--no-ff", "--no-edit", "cote");
    const ici = process.cwd();
    try {
      process.chdir(dossier);
      assert.equal(documentsSeuls("HEAD", 6), true);
      assert.equal(documentsSeuls("HEAD", 3), false);
    } finally {
      process.chdir(ici);
    }
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
});

test("B-27 : le site part après le serveur", () => {
  const path = require("node:path");
  const fs = require("node:fs");
  const ci = fs.readFileSync(path.join(__dirname, "../../.github/workflows/ci.yml"), "utf8");
  const bloc = (travail) =>
    ci.split(/^ {2}(?=\S)/m).find((texte) => texte.startsWith(`${travail}:`)) ?? "";
  const attendus = (travail) => /^ {4}needs: \[(.*)\]$/m.exec(bloc(travail))?.[1].split(", ") ?? [];
  assert.ok(attendus("deploy").includes("deploy-server"));
  assert.deepEqual(attendus("deploy-server"), [
    "check",
    "parties",
    "mondes",
    "database",
    "gardien",
  ]);
  const etapes = [...bloc("deploy-server").matchAll(/^ {6}- (?:name: )?(.*)$/gm)].map(
    ([, nom]) => nom,
  );
  const envoi = etapes.indexOf("Déployer la fonction du jeu");
  assert.ok(envoi > 0);
  assert.deepEqual(etapes.slice(envoi + 1), ["La fonction répond et refuse un inconnu"]);
});
