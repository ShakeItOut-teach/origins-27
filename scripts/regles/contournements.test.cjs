// Les essais nés des relectures du gardien : chaque contournement qu'il a trouvé est ici, et
// chaque faux refus aussi.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const controles = require("./controles.cjs");

const regles = (ecarts) => ecarts.map((ecart) => ecart.regle);
const base = (...textes) =>
  regles(
    controles.accesDeLaBase(
      textes.map((texte, i) => ({
        chemin: `supabase/migrations/2026010${String(i + 1)}000000_m.sql`,
        texte,
      })),
    ),
  );

const TABLE = "create table public.t (id int);\nalter table public.t enable row level security;";
const RETRAIT = "revoke all on function public.f (int) from public, anon, authenticated;";
const FONCTION = `create function public.f (p int) returns int language sql as $$ select 1 $$;\n${RETRAIT}`;

test("B-10 : un droit rendu à toutes les fonctions d'un coup est vu", () => {
  const rendu = "grant execute on all functions in schema public to anon;";
  assert.deepEqual(base(FONCTION, rendu), ["B-10/droits"]);
  const retire =
    "revoke execute on all functions in schema public from public, anon, authenticated;";
  const ouverte = "create function public.f (p int) returns int language sql as $$ select 1 $$;";
  assert.deepEqual(base(ouverte, retire), []);
});

test("B-09 : une protection coupée au milieu d'un alter table est vue", () => {
  const coupe = "alter table public.t add column x int, disable row level security;";
  assert.deepEqual(base(TABLE, coupe), ["B-09/rls"]);
});

test("B-09, B-10 : renommer ne fait pas perdre la trace", () => {
  const table =
    "alter table public.t rename to u;\nalter table public.u disable row level security;";
  assert.deepEqual(base(TABLE, table), ["B-09/rls"]);
  const fonction =
    "alter function public.f (int) rename to g;\ngrant execute on function public.g (int) to anon;";
  assert.deepEqual(base(FONCTION, fonction), ["B-10/droits"]);
});

test("B-09 : un commentaire ou un texte qui contient $$ ou ; ne cache rien", () => {
  const commentaire = "-- prix en $$\ncreate table public.a (id int);\n-- fin $$";
  assert.deepEqual(base(commentaire), ["B-09/rls"]);
  const bloc = "/* $$ */ create table public.a (id int); /* $$ */";
  assert.deepEqual(base(bloc), ["B-09/rls"]);
  const texte = "insert into public.z values ('a; $$ b');\ncreate table public.a (id int);";
  assert.deepEqual(base(texte), ["B-09/rls"]);
});

test("B-10 : un corps entre apostrophes n'est pas coupé à ses points-virgules", () => {
  const corps = `create function public.f (p int) returns int language sql security definer as 'select 1; select 2';\n${RETRAIT}`;
  assert.deepEqual(base(corps), ["B-10/search_path"]);
});

test("B-10 : une seconde version d'une fonction est refusée", () => {
  const seconde = "create function public.f (p text) returns int language sql as $$ select 1 $$;";
  assert.deepEqual(base(FONCTION, seconde), ["B-10/nom"]);
  const meme =
    "create or replace function public.f (p int) returns int language sql as $$ select 2 $$;";
  assert.deepEqual(base(FONCTION, meme), []);
});

test("B-10 : le search_path doit être vide, et le rester", () => {
  const definer = (chemin) =>
    `create function public.f (p int) returns int language sql security definer ${chemin} as $$ select 1 $$;\n${RETRAIT}`;
  assert.deepEqual(base(definer("set search_path = ''")), []);
  assert.deepEqual(base(definer("set search_path = '', public")), ["B-10/search_path"]);
  assert.deepEqual(base(definer("set search_path = 'public'")), ["B-10/search_path"]);
  const remis = "alter function public.f (int) reset all;";
  assert.deepEqual(base(definer("set search_path = ''"), remis), ["B-10/search_path"]);
});

test("B-10 : des paramètres à parenthèses ne font pas refuser à tort", () => {
  const fonction =
    "create function public.f (p numeric(10,2)) returns int language sql as $$ select 1 $$;\nrevoke all on function public.f (numeric(10,2)) from public, anon, authenticated;";
  assert.deepEqual(base(fonction), []);
});

test("B-09 : une vue ne contourne pas les règles d'accès", () => {
  assert.deepEqual(base("create view public.v as select 1;"), ["B-09/vue"]);
  assert.deepEqual(base("create materialized view public.v as select 1;"), ["B-09/vue"]);
  assert.deepEqual(base("create view public.v with (security_invoker = true) as select 1;"), []);
  const regle = "alter view public.v set (security_invoker = true);";
  assert.deepEqual(base("create view public.v as select 1;", regle), []);
  const defait = "alter view public.v set (security_invoker = false);";
  assert.deepEqual(base("create view public.v as select 1;", regle, defait), ["B-09/vue"]);
  assert.deepEqual(base("create view public.v as select 1;", "drop view public.v;"), []);
});

test("B-10 : recréer une fonction avec la même signature n'est pas une seconde version", () => {
  const origine = `create function public.m (a int,b int) returns int language sql as $ select 1 $;
revoke all on function public.m (int, int) from public, anon, authenticated;`;
  const recree = (parametres) =>
    `create or replace function public.m (${parametres}) returns int language sql as $ select 2 $;`;
  assert.deepEqual(base(origine, recree("a int, b int")), []);
  assert.deepEqual(base(origine, recree("a int,\n  b int default 0")), []);
  assert.deepEqual(base(origine, recree("a int, b text")), ["B-10/nom"]);
});

const feuille = (texte) =>
  regles(controles.feuillesDeStyle([{ chemin: "packages/client/src/theme/app.css", texte }]));

test("F-08 : une couleur cachée dans un repli, un dégradé ou une suite de valeur est vue", () => {
  const refusees = [
    ".a { color: var(--ink, red); }",
    ".a { color: var(--ink, #f00); }",
    ".a { background-image: linear-gradient(red, blue); }",
    ".a { mask: linear-gradient(black, transparent); }",
    "    linear-gradient(to right, gold, var(--ink));",
  ];
  for (const texte of refusees) assert.deepEqual(feuille(texte), ["F-08/couleur"], texte);
  const permises = [
    ".a { color: var(--ink); background: linear-gradient(var(--ink), transparent); }",
    ".a { white-space: nowrap; transition: color 0.2s; }",
    ".gold, #red, .a:not(.blue) { top: 0; }",
    '.a[data-camp="red"] { top: 0; }',
    "#face {",
    "#bed, .a:hover {",
    "@keyframes gold {",
  ];
  for (const texte of permises) assert.deepEqual(feuille(texte), [], texte);
});

test("F-08 : une police de secours écrite à côté du jeton est refusée", () => {
  assert.deepEqual(feuille(".a { font-family: var(--font-text), Arial; }"), ["F-08/police"]);
  assert.deepEqual(feuille(".a { font: 12px Arial, var(--font-text) }"), []);
  assert.deepEqual(feuille(".a { font: 12px var(--font-text), Arial; }"), ["F-08/police"]);
});

const touche = (chemin) => controles.gardeFous([{ etat: "A", chemin }], []).length;

test("C-02 : un réglage placé dans un sous-dossier fait partie de la barrière", () => {
  const gardes = [
    "packages/core/eslint.config.mjs",
    "packages/core/.eslintrc.json",
    "packages/core/.prettierrc",
    "packages/client/prettier.config.js",
    "packages/client/src/.editorconfig",
    "packages/client/src/ui/tsconfig.json",
    "packages/client/tsconfig.app.json",
    "packages/core/vitest.config.ts",
    "packages/core/.npmrc",
    "lefthook-local.yml",
    ".lefthook.yml",
    ".commitlintrc.json",
    "packages/core/.commitlintrc",
  ];
  for (const chemin of gardes) assert.equal(touche(chemin), 1, chemin);
  assert.equal(touche("packages/core/src/config.ts"), 0);
});

const paquet = (avant, apres) => [
  {
    chemin: "packages/core/package.json",
    avant: JSON.stringify(avant),
    apres: JSON.stringify(apres),
  },
];
const reglages = (avant, apres, adrs = []) =>
  regles(controles.dependances({ paquets: paquet(avant, apres), verrouChange: false, adrs }));

test("C-02 : un réglage glissé dans un package.json demande un ADR", () => {
  assert.deepEqual(reglages({}, { prettier: { requirePragma: true } }), ["C-02"]);
  assert.deepEqual(reglages({}, { eslintConfig: { root: true } }), ["C-02"]);
  assert.deepEqual(reglages({ packageManager: "pnpm@1" }, { packageManager: "pnpm@2" }), ["C-02"]);
  assert.deepEqual(reglages({}, { commitlint: { rules: {} } }), ["C-02"]);
  assert.deepEqual(reglages({}, { pnpm: { onlyBuiltDependencies: ["esbuild"] } }), ["C-02"]);
  assert.deepEqual(reglages({ name: "a" }, { name: "b" }), []);
});

test("C-07 : un ADR qui parle d'une autre bibliothèque n'ouvre pas celle-ci", () => {
  const ajout = [{}, { dependencies: { zod: "4.0.0" } }];
  assert.deepEqual(reglages(...ajout, ["On ajoute zod-extra pour telle raison."]), ["C-07"]);
  assert.deepEqual(reglages(...ajout, ["On ajoute @scope/zod pour telle raison."]), ["C-07"]);
  assert.deepEqual(reglages(...ajout, ["On ajoute `zod` pour valider les entrées."]), []);
});

const affaibli = (texte, chemin = "packages/core/src/a.test.ts") =>
  controles.controlesAffaiblis([{ chemin, texte }]).length;

test("C-02 : un test sauté par un nom entre crochets est refusé", () => {
  assert.equal(affaibli('it["skip"]("a", () => {});'), 1);
  // Les options { skip: true } et { retry: 3 } d'un test sont refusées par le lint, qui les
  // distingue d'un champ du même nom dans le code testé : ici, rien ne doit être refusé.
  assert.equal(affaibli("const magasin = createStore({ retry: 3 });"), 0);
  assert.equal(affaibli('it("ne montre que ce qui est ouvert", () => {});'), 0);
  assert.equal(affaibli('it("shows only the open ones", () => {});'), 0);
});

test("C-04 : une marque « à faire » se voit, en majuscules comme en minuscules", () => {
  const code = "packages/core/src/a.ts";
  assert.equal(affaibli("// todo finir", code), 1);
  assert.equal(affaibli("// Todo: finir", code), 1);
  // Une phrase française ordinaire ne doit jamais être refusée : ce cas reste au gardien.
  assert.equal(affaibli("// Le bouton n'a plus rien à faire : l'aide est déjà venue.", code), 0);
  assert.equal(affaibli("const todoList = [];", code), 0);
});

test("C-01 : le code du jeu n'admet qu'une liste fermée de fichiers", () => {
  const dans = (chemin) => controles.langage([{ chemin, texte: "" }]).length;
  assert.equal(dans("packages/data/src/textes.json"), 1);
  assert.equal(dans("packages/client/src/ui/A.vue"), 1);
  assert.equal(dans("packages/client/src/theme/app.css"), 0);
  assert.equal(dans("packages/client/src/vite-env.d.ts"), 0);
  assert.equal(dans("packages/client/public/manifest.webmanifest"), 0);
});

test("C-15 : deux ADR ne portent jamais le même numéro (un renvoi « ADR 0137 » doit viser un seul texte)", () => {
  const dossier = require("node:path").resolve(__dirname, "..", "..", "docs", "adr");
  const numeros = new Map();
  for (const nom of require("node:fs").readdirSync(dossier)) {
    const numero = /^(\d{4})-/.exec(nom)?.[1];
    if (numero === undefined) continue;
    numeros.set(numero, [...(numeros.get(numero) ?? []), nom]);
  }
  const doubles = [...numeros.values()].filter((noms) => noms.length > 1);
  assert.deepEqual(doubles, []);
});
