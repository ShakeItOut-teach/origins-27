const { test } = require("node:test");
const assert = require("node:assert/strict");
const controles = require("./controles.cjs");

const nombre = (chemin, texte) => controles.commentaires([{ chemin, texte }])[0]?.poids ?? 0;
const TS = "packages/core/src/a.ts";

test("C-04 : un commentaire de ligne, de bloc ou de documentation est compté, ligne par ligne", () => {
  assert.equal(nombre(TS, "// un\nconst a = 1;\n"), 1);
  assert.equal(nombre(TS, "/* un\n   deux */\nconst a = 1;\n"), 2);
  assert.equal(nombre(TS, "/**\n * doc\n */\nexport function f() {}\n"), 3);
  assert.equal(nombre(TS, "const a = 1;\n// fin du fichier\n"), 1);
});

test("C-04 : un commentaire en fin de ligne de code est compté", () => {
  assert.equal(nombre(TS, "const a = 1; // pourquoi\nconst b = 2;\n"), 1);
  assert.equal(nombre(TS, "const a = 1 /* ici */ + 2;\n"), 1);
  assert.equal(nombre(TS, "f(a, // un\n  b); // deux\n"), 2);
});

test("C-04 : deux commentaires sur une même ligne font une ligne", () => {
  assert.equal(nombre(TS, "const a = /* x */ 1; // y\n"), 1);
});

test("C-04 : // ou /* dans un texte, une adresse, un gabarit ou une expression régulière n'est pas un commentaire", () => {
  const texte = [
    'const url = "https://origins27.com/jeu";',
    "const b = '/* pas un commentaire */';",
    "const c = `// toujours pas ${url} /* non */`;",
    "const d = /\\/\\/+/g;",
    "const e = 6 / 2 / 3;",
    "",
  ].join("\n");
  assert.equal(nombre(TS, texte), 0);
});

test("C-04 : dans un écran, le texte affiché n'est pas un commentaire, {/* … */} en est un", () => {
  const ecran = "packages/client/src/ui/A.tsx";
  assert.equal(nombre(ecran, "export const A = () => <p>a // b /* c */</p>;\n"), 0);
  assert.equal(nombre(ecran, "export const A = () => <p>// b</p>;\n"), 0);
  assert.equal(nombre(ecran, "export const A = () => (\n  <p>\n    /* c */ d\n  </p>\n);\n"), 0);
  assert.equal(
    nombre(ecran, "export const A = () => (\n  <p>\n    {/* note */}\n    a\n  </p>\n);\n"),
    1,
  );
});

test("C-04 : un commentaire caché dans une substitution de gabarit est compté", () => {
  assert.equal(nombre(TS, "const a = `x${/* ici */ 1}y`;\n"), 1);
});

test("C-04 : la consigne /// <reference … /> est permise, rien d'autre ne l'est", () => {
  const dts = "packages/client/src/vite-env.d.ts";
  assert.equal(nombre(dts, '/// <reference types="vite/client" />\n'), 0);
  assert.equal(nombre(dts, '/// <reference types="vite/client" /> et un mot\n'), 1);
  assert.equal(nombre(dts, "/// une explication\n"), 1);
  assert.equal(nombre(TS, "// eslint-disable-next-line no-console\nconsole.log(1);\n"), 1);
});

test("C-04 : la ligne #! en tête d'un script n'est pas un commentaire", () => {
  assert.equal(nombre("scripts/a.cjs", "#!/usr/bin/env node\nconst a = 1;\n"), 0);
  assert.equal(nombre("scripts/a.cjs", "#!/usr/bin/env node\n// un\nconst a = 1;\n"), 1);
});

test("C-04 : les scripts .cjs, .mjs et .js sont lus comme du code", () => {
  assert.equal(nombre("scripts/a.cjs", "// un\nconst a = '// non';\n"), 1);
  assert.equal(nombre("scripts/a.mjs", "export const a = 1; /* un */\n"), 1);
  assert.equal(nombre("packages/client/public/sw.js", "self.a = 1; // un\n"), 1);
});

test("C-04 : feuille de style, /* */ compté, ni dans un texte ni dans une adresse", () => {
  const css = "packages/client/src/theme/a.css";
  assert.equal(nombre(css, "/* un\n   deux */\n.a { color: var(--ink); } /* trois */\n"), 3);
  assert.equal(nombre(css, '.a::before { content: "/* non */"; }\n'), 0);
  assert.equal(nombre(css, ".a { background: url(https://a.b/c.png); }\n"), 0);
  assert.equal(nombre(css, ".a { content: '\\'/* non */'; }\n"), 0);
  assert.equal(nombre(css, ".a {}\n/* jamais fermé\n"), 1);
});

test("C-04 : SQL, -- et /* */ comptés, en fin de ligne aussi", () => {
  const sql = "supabase/migrations/20990101000000_a.sql";
  assert.equal(nombre(sql, "-- un\ncreate table public.a (id int); -- deux\n"), 2);
  assert.equal(nombre(sql, "/* un /* imbriqué */\n   toujours */\nselect 1;\n"), 2);
});

test("C-04 : SQL, -- dans un texte, un nom entre guillemets ou un texte E'' n'est pas un commentaire", () => {
  const sql = "supabase/tests/a.sql";
  assert.equal(nombre(sql, "select '--', 'l''a -- b', \"col--x\";\n"), 0);
  assert.equal(nombre(sql, "select E'a\\' -- b';\n"), 0);
  assert.equal(nombre(sql, "select 'https://a.b/c' as u; select a$b$c from t;\n"), 0);
});

test("C-04 : SQL, un commentaire dans le corps d'une fonction ou d'une tâche $cron$ est compté", () => {
  const sql = "supabase/migrations/20990101000000_a.sql";
  const corps = [
    "create function public.f() returns int language plpgsql as $$",
    "begin",
    "  -- un",
    "  return 1; /* deux */",
    "end;",
    "$$;",
    "select cron.schedule('a', '* * * * *', $cron$",
    "  select 1; -- trois",
    "$cron$);",
    "select $$ '-- dans un corps, un texte reste un texte' $$;",
    "",
  ].join("\n");
  assert.equal(nombre(sql, corps), 3);
});

test("C-04 : seuls packages, scripts et supabase sont lus", () => {
  assert.equal(nombre("docs/a.ts", "// un\n"), 0);
  assert.equal(nombre("eslint.config.js", "// un\n"), 0);
  assert.equal(nombre("packages/client/index.html", "<!-- un -->\n"), 0);
  assert.equal(nombre("packages/data/package.json", "{}\n"), 0);
  assert.equal(nombre("supabase/config.toml", "# un\n"), 0);
});

test("C-04 : un fichier neuf n'a droit à aucun commentaire, un fichier en dette ne peut que baisser", () => {
  const fichiers = (texte) => [{ chemin: TS, texte }];
  const registre = { "C-04/commentaire": { [TS]: 2 } };
  const compare = (texte, r) =>
    controles.comparerAuRegistre(controles.commentaires(fichiers(texte)), r);

  assert.equal(compare("// un\n", {}).nouveaux.length, 1);
  assert.equal(compare("// un\n// deux\nconst a = 1;\n", registre).nouveaux.length, 0);
  const plus = compare("// un\n// deux\nconst a = 1; // trois\n", registre);
  assert.equal(plus.nouveaux.length, 1);
  assert.match(plus.nouveaux[0].message, /3 lignes de commentaire \(lignes 1, 2, 3\)/);
  const moins = compare("// un\nconst a = 1;\n", registre);
  assert.deepEqual(
    moins.aRetirer.map((r) => [r.cle, r.reel]),
    [[TS, 1]],
  );
});

test("registre : la dette d'une règle nouvelle n'entre que par un ADR nouveau qui la nomme", () => {
  const avant = { "C-03/fichier": { "a.ts": 3 } };
  const apres = { ...avant, "C-04/commentaire": { "a.ts": 5 } };
  const adr = "Les commentaires existants sont comptés (`C-04/commentaire`).";
  const refus = (adrs) => controles.detteQuiBaisse(avant, apres, "dette.json", adrs);

  assert.equal(refus([]).length, 1);
  assert.equal(refus(["Un ADR qui parle d'autre chose."]).length, 1);
  assert.deepEqual(refus([adr]), []);
});

test("registre : un ADR ne rouvre jamais la dette d'une règle déjà comptée", () => {
  const avant = { "C-04/commentaire": { "a.ts": 2 } };
  const adr = "`C-04/commentaire`";
  const ajout = { "C-04/commentaire": { "a.ts": 2, "b.ts": 1 } };
  const hausse = { "C-04/commentaire": { "a.ts": 3 } };
  assert.equal(controles.detteQuiBaisse(avant, ajout, "dette.json", [adr]).length, 1);
  assert.equal(controles.detteQuiBaisse(avant, hausse, "dette.json", [adr]).length, 1);
});
