// Les essais de la barrière elle-même : un contrôle qui se trompe rassure à tort.
// Lancés par `pnpm regles:essais` (dans `pnpm check`), avec l'outil de test de Node.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const controles = require("./controles.cjs");
const { mesurer } = require("./mesures.cjs");
const { MARQUE, replier } = require("./gardien.cjs");

const lignes = (nombre, ligne = "const a = 1;") => `${Array(nombre).fill(ligne).join("\n")}\n`;
const regles = (ecarts) => ecarts.map((ecart) => ecart.regle);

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

test("C-03 : fonction 80 lignes, composant 150 lignes", () => {
  const corps = (nombre) => `{\n${lignes(nombre, "  f();")}}\n`;
  const fonction = [
    { chemin: "packages/client/src/ui/A.tsx", texte: `function aide() ${corps(90)}` },
  ];
  const composant = [
    { chemin: "packages/client/src/ui/A.tsx", texte: `function Fiche() ${corps(90)}` },
  ];
  const gros = [
    { chemin: "packages/client/src/ui/A.tsx", texte: `function Fiche() ${corps(160)}` },
  ];
  assert.deepEqual(regles(controles.codeDuJeu(fonction)), ["C-03/fonction"]);
  assert.deepEqual(controles.codeDuJeu(composant), []);
  assert.deepEqual(regles(controles.codeDuJeu(gros)), ["C-03/fonction"]);
});

test("C-03 : ce qui n'est pas le code du jeu n'est pas mesuré", () => {
  assert.deepEqual(
    controles.codeDuJeu([{ chemin: "scripts/make-video.cjs", texte: lignes(900) }]),
    [],
  );
});

test("F-07 : un texte en dur dans un écran est refusé, une traduction non", () => {
  const texte = [
    "export function A() {",
    '  return <p aria-label="Fermer" title={t("x")}>Bonjour {t("y")} <b>{"Salut"}</b> 12 %</p>;',
    "}",
  ].join("\n");
  const ecarts = controles.codeDuJeu([{ chemin: "packages/client/src/ui/A.tsx", texte }]);
  assert.deepEqual(regles(ecarts), ["F-07/texte", "F-07/texte", "F-07/texte"]);
});

test("F-08, F-09 : couleur, police et !important hors des feuilles prévues", () => {
  const feuille = (chemin, texte) => controles.feuillesDeStyle([{ chemin, texte }]);
  const fautive = ".a { color: #fff; }\n.b { font-family: Arial; }\n.c { margin: 0 !important; }\n";
  assert.deepEqual(regles(feuille("packages/client/src/theme/app.css", fautive)), [
    "F-08/couleur",
    "F-08/police",
    "F-09/important",
  ]);
  const propre =
    "/* #fff en commentaire */\n.a { color: var(--ink); font-family: var(--font-text); }\n";
  assert.deepEqual(feuille("packages/client/src/theme/app.css", propre), []);
  assert.deepEqual(
    feuille("packages/client/src/theme/tokens.css", ":root { --ink: #1e1b18; }\n"),
    [],
  );
  assert.deepEqual(
    feuille("packages/client/src/theme/motion.css", "* { animation: none !important; }\n"),
    [],
  );
  assert.deepEqual(regles(feuille("packages/client/src/ui/a.css", lignes(401, ".a { top: 0; }"))), [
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

test("B-09 : une table sans règles d'accès est refusée", () => {
  const sans = [migration("create table public.a (id int);")];
  const avec = [
    migration("create table public.a (id int);\nalter table public.a enable row level security;"),
  ];
  assert.deepEqual(regles(controles.accesDeLaBase(sans)), ["B-09/rls"]);
  assert.deepEqual(controles.accesDeLaBase(avec), []);
});

test("B-09 : la protection peut venir d'une migration suivante", () => {
  const deux = [
    migration("create table public.a (id int);"),
    migration("alter table public.a enable row level security;", "20260102000000_b.sql"),
  ];
  assert.deepEqual(controles.accesDeLaBase(deux), []);
});

const fonction = (options, droits) =>
  `create function public.f (p int) returns int language plpgsql ${options} as $$\nbegin\n  -- create table public.piege (id int);\n  return 1;\nend;\n$$;\n${droits}`;
const RETRAIT =
  "revoke all on function\n  public.f (int),\n  public.g (int)\nfrom public, anon, authenticated;";

test("B-10 : security definer exige un search_path vide", () => {
  const ouverte = [migration(fonction("security definer", RETRAIT))];
  const fermee = [migration(fonction("security definer set search_path = ''", RETRAIT))];
  assert.deepEqual(regles(controles.accesDeLaBase(ouverte)), ["B-10/search_path"]);
  assert.deepEqual(controles.accesDeLaBase(fermee), []);
});

test("B-10 : une fonction non retirée à tous est refusée", () => {
  const partiel = "revoke all on function public.f (int) from anon;";
  assert.deepEqual(regles(controles.accesDeLaBase([migration(fonction("", ""))])), ["B-10/droits"]);
  assert.deepEqual(regles(controles.accesDeLaBase([migration(fonction("", partiel))])), [
    "B-10/droits",
  ]);
  assert.deepEqual(controles.accesDeLaBase([migration(fonction("", RETRAIT))]), []);
});

test("B-10 : le corps d'une fonction n'est pas lu comme des instructions", () => {
  const tables = controles
    .accesDeLaBase([migration(fonction("", RETRAIT))])
    .filter((e) => e.regle === "B-09/rls");
  assert.deepEqual(tables, []);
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
  assert.equal(dans("packages/server/src/a.ts", publique).length, 1);
  assert.equal(dans("packages/client/src/game/config.ts", publique).length, 0);
  assert.equal(dans("packages/client/public/a.png", jeton).length, 0);
});

test("C-01, C-02, C-04 : un contrôle affaibli est refusé", () => {
  const interdits = [
    "// eslint-disable-next-line no-console",
    "// @ts-ignore",
    "// @ts-expect-error",
    'it.skip("plus tard", () => {});',
    'describe.only("moi", () => {});',
    'test.todo("un jour");',
    "/* v8 ignore next */",
    "// TODO: finir",
  ];
  for (const texte of interdits) {
    assert.equal(
      controles.controlesAffaiblis([{ chemin: "packages/core/src/a.ts", texte }]).length,
      1,
      texte,
    );
  }
  const propre = 'it("passe", () => {});\nconst todoList = [];\n';
  assert.deepEqual(
    controles.controlesAffaiblis([{ chemin: "packages/core/src/a.ts", texte: propre }]),
    [],
  );
});

const ADR = { etat: "A", chemin: "docs/adr/0099-une-decision.md" };

test("C-07 : une dépendance ajoutée sans ADR est refusée", () => {
  const avant = JSON.stringify({ dependencies: { a: "1.0.0" } });
  const apres = JSON.stringify({ dependencies: { a: "1.0.0", b: "2.0.0" } });
  const paquets = [{ chemin: "packages/client/package.json", avant, apres }];
  assert.deepEqual(regles(controles.dependances(paquets, [])), ["C-07"]);
  assert.deepEqual(controles.dependances(paquets, [ADR]), []);
  assert.deepEqual(controles.dependances([{ ...paquets[0], apres: avant }], []), []);
});

test("C-02 : changer les commandes de la racine demande un ADR", () => {
  const avant = JSON.stringify({ scripts: { check: "pnpm lint && pnpm test" } });
  const apres = JSON.stringify({ scripts: { check: "pnpm test" } });
  assert.deepEqual(regles(controles.dependances([{ chemin: "package.json", avant, apres }], [])), [
    "C-02",
  ]);
  assert.deepEqual(
    controles.dependances([{ chemin: "packages/core/package.json", avant, apres }], []),
    [],
  );
});

test("C-02 : toucher à la barrière demande un ADR", () => {
  const touche = [
    { etat: "M", chemin: "eslint.config.js" },
    { etat: "M", chemin: "scripts/regles/controles.cjs" },
    { etat: "M", chemin: ".github/workflows/ci.yml" },
    { etat: "M", chemin: "docs/regles/backend.md" },
    { etat: "M", chemin: "docs/regles/dette.json" },
    { etat: "M", chemin: "packages/core/src/a.ts" },
  ];
  assert.equal(controles.gardeFous(touche).length, 4);
  assert.deepEqual(controles.gardeFous([...touche, ADR]), []);
  assert.equal(controles.gardeFous([...touche, { etat: "M", chemin: ADR.chemin }]).length, 4);
});

test("dette : un écart nouveau est refusé, un écart corrigé doit sortir du registre", () => {
  const ecarts = [
    { regle: "C-03/fichier", fichier: "a.ts", poids: 10, message: "" },
    { regle: "F-08/couleur", fichier: "a.css", message: "" },
    { regle: "F-08/couleur", fichier: "a.css", message: "" },
  ];
  const juste = { "C-03/fichier": { "a.ts": 10 }, "F-08/couleur": { "a.css": 2 } };
  assert.deepEqual(controles.comparerAuRegistre(ecarts, juste).nouveaux, []);
  assert.deepEqual(controles.comparerAuRegistre(ecarts, juste).aRetirer, []);

  const serre = { "C-03/fichier": { "a.ts": 9 }, "F-08/couleur": { "a.css": 2 } };
  assert.deepEqual(regles(controles.comparerAuRegistre(ecarts, serre).nouveaux), ["C-03/fichier"]);
  assert.equal(controles.comparerAuRegistre(ecarts, {}).nouveaux.length, 3);

  const large = { ...juste, "B-04/taille": { "index.ts": 5 } };
  assert.deepEqual(controles.comparerAuRegistre(ecarts, large).aRetirer, [
    { regle: "B-04/taille", fichier: "index.ts", permis: 5, reel: 0 },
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

test("dette : le registre d'ESLint se lit dans la même forme", () => {
  const texte = JSON.stringify({ "a.tsx": { "no-restricted-syntax": { count: 2 } } });
  assert.deepEqual(controles.registreEslint(texte), { "no-restricted-syntax": { "a.tsx": 2 } });
});

test("gardien : la marque du verdict et le pliage du résumé", () => {
  const arbre = "a".repeat(40);
  assert.equal(
    MARQUE.exec(`chore(gardien): bon à sortir\n\nRelu.\n\nArbre-relu: ${arbre}\n`)?.[1],
    arbre,
  );
  assert.equal(MARQUE.exec(`Texte Arbre-relu: ${arbre}`), null);
  const plie = replier("mot ".repeat(60));
  assert.ok(plie.split("\n").every((ligne) => ligne.length <= 96));
  assert.equal(plie.split(/\s+/).length, 60);
});
