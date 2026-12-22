const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const controles = require("./controles.cjs");

const count = (file, text) =>
  controles.commentaires([{ chemin: file, texte: text }])[0]?.poids ?? 0;
const TS = "packages/core/src/a.ts";

test("C-04 : un commentaire de ligne, de bloc ou de documentation est compté, ligne par ligne", () => {
  assert.equal(count(TS, "// un\nconst a = 1;\n"), 1);
  assert.equal(count(TS, "/* un\n   deux */\nconst a = 1;\n"), 2);
  assert.equal(count(TS, "/**\n * doc\n */\nexport function f() {}\n"), 3);
  assert.equal(count(TS, "const a = 1;\n// fin du fichier\n"), 1);
});

test("C-04 : un commentaire en fin de ligne de code est compté", () => {
  assert.equal(count(TS, "const a = 1; // pourquoi\nconst b = 2;\n"), 1);
  assert.equal(count(TS, "const a = 1 /* ici */ + 2;\n"), 1);
  assert.equal(count(TS, "f(a, // un\n  b); // deux\n"), 2);
});

test("C-04 : deux commentaires sur une même ligne font une ligne", () => {
  assert.equal(count(TS, "const a = /* x */ 1; // y\n"), 1);
});

test("C-04 : // ou /* dans un texte, une adresse, un gabarit ou une expression régulière n'est pas un commentaire", () => {
  const source = [
    'const url = "https://origins27.com/jeu";',
    "const b = '/* pas un commentaire */';",
    "const c = `// toujours pas ${url} /* non */`;",
    "const d = /\\/\\/+/g;",
    "const e = 6 / 2 / 3;",
    "",
  ].join("\n");
  assert.equal(count(TS, source), 0);
});

test("C-04 : dans un écran, le texte affiché n'est pas un commentaire, {/* … */} en est un", () => {
  const screen = "packages/client/src/ui/A.tsx";
  assert.equal(count(screen, "export const A = () => <p>a // b /* c */</p>;\n"), 0);
  assert.equal(count(screen, "export const A = () => <p>// b</p>;\n"), 0);
  assert.equal(count(screen, "export const A = () => (\n  <p>\n    /* c */ d\n  </p>\n);\n"), 0);
  assert.equal(
    count(screen, "export const A = () => (\n  <p>\n    {/* note */}\n    a\n  </p>\n);\n"),
    1,
  );
});

test("C-04 : un commentaire caché dans une substitution de gabarit est compté", () => {
  assert.equal(count(TS, "const a = `x${/* ici */ 1}y`;\n"), 1);
});

test("C-04 : la consigne /// <reference … /> est permise, rien d'autre ne l'est", () => {
  const declarations = "packages/client/src/vite-env.d.ts";
  assert.equal(count(declarations, '/// <reference types="vite/client" />\n'), 0);
  assert.equal(count(declarations, '/// <reference types="vite/client" /> et un mot\n'), 1);
  assert.equal(count(declarations, "/// une explication\n"), 1);
  assert.equal(count(TS, "// eslint-disable-next-line no-console\nconsole.log(1);\n"), 1);
});

test("C-04 : la ligne #! en tête d'un script n'est pas un commentaire", () => {
  assert.equal(count("scripts/a.cjs", "#!/usr/bin/env node\nconst a = 1;\n"), 0);
  assert.equal(count("scripts/a.cjs", "#!/usr/bin/env node\n// un\nconst a = 1;\n"), 1);
});

test("C-04 : les scripts .cjs, .mjs et .js sont lus comme du code", () => {
  assert.equal(count("scripts/a.cjs", "// un\nconst a = '// non';\n"), 1);
  assert.equal(count("scripts/a.mjs", "export const a = 1; /* un */\n"), 1);
  assert.equal(count("packages/client/public/sw.js", "self.a = 1; // un\n"), 1);
});

test("C-04 : feuille de style, /* */ compté, ni dans un texte ni dans une adresse", () => {
  const css = "packages/client/src/theme/a.css";
  assert.equal(count(css, "/* un\n   deux */\n.a { color: var(--ink); } /* trois */\n"), 3);
  assert.equal(count(css, '.a::before { content: "/* non */"; }\n'), 0);
  assert.equal(count(css, ".a { background: url(https://a.b/c.png); }\n"), 0);
  assert.equal(count(css, ".a { content: '\\'/* non */'; }\n"), 0);
  assert.equal(count(css, ".a {}\n/* jamais fermé\n"), 1);
});

test("C-04 : SQL, -- et /* */ comptés, en fin de ligne aussi", () => {
  const sql = "supabase/migrations/20990101000000_a.sql";
  assert.equal(count(sql, "-- un\ncreate table public.a (id int); -- deux\n"), 2);
  assert.equal(count(sql, "/* un /* imbriqué */\n   toujours */\nselect 1;\n"), 2);
});

test("C-04 : SQL, -- dans un texte, un nom entre guillemets ou un texte E'' n'est pas un commentaire", () => {
  const sql = "supabase/tests/a.sql";
  assert.equal(count(sql, "select '--', 'l''a -- b', \"col--x\";\n"), 0);
  assert.equal(count(sql, "select E'a\\' -- b';\n"), 0);
  assert.equal(count(sql, "select 'https://a.b/c' as u; select a$b$c from t;\n"), 0);
});

test("C-04 : SQL, un commentaire dans le corps d'une fonction ou d'une tâche $cron$ est compté", () => {
  const sql = "supabase/migrations/20990101000000_a.sql";
  const body = [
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
  assert.equal(count(sql, body), 3);
});

test("C-04 : seuls packages, scripts et supabase sont lus", () => {
  assert.equal(count("docs/a.ts", "// un\n"), 0);
  assert.equal(count("eslint.config.js", "// un\n"), 0);
  assert.equal(count("packages/client/index.html", "<!-- un -->\n"), 0);
  assert.equal(count("packages/data/package.json", "{}\n"), 0);
  assert.equal(count("supabase/config.toml", "# un\n"), 0);
});

test("C-04 : un fichier neuf n'a droit à aucun commentaire, un fichier en dette ne peut que baisser", () => {
  const files = (text) => [{ chemin: TS, texte: text }];
  const debt = { "C-04/commentaire": { [TS]: 2 } };
  const compare = (text, r) => controles.comparerAuRegistre(controles.commentaires(files(text)), r);

  assert.equal(compare("// un\n", {}).nouveaux.length, 1);
  assert.equal(compare("// un\n// deux\nconst a = 1;\n", debt).nouveaux.length, 0);
  const more = compare("// un\n// deux\nconst a = 1; // trois\n", debt);
  assert.equal(more.nouveaux.length, 1);
  assert.match(more.nouveaux[0].message, /3 lignes de commentaire \(lignes 1, 2, 3\)/);
  const fewer = compare("// un\nconst a = 1;\n", debt);
  assert.deepEqual(
    fewer.aRetirer.map((r) => [r.cle, r.reel]),
    [[TS, 1]],
  );
});

test("C-04 : SQL, une citation juste après un mot finissant par e n'est pas un texte E''", () => {
  assert.equal(count("supabase/tests/a.sql", "select 1 where a like'%\\'; -- note\n"), 1);
});

test("C-04 : la consigne /// <reference /> accepte les deux guillemets, en TypeScript seulement", () => {
  assert.equal(
    count("packages/client/src/vite-env.d.ts", "/// <reference types='vite/client' />\n"),
    0,
  );
  assert.equal(count("scripts/a.cjs", '/// <reference path="la garde evite le piege" />\n'), 1);
  assert.equal(count("scripts/a.cjs", '/// <reference types="vite/client" />\n'), 1);
});

test("C-04 : l'écart dit « ligne » au singulier et pointe le commentaire ajouté", () => {
  const [single] = controles.commentaires([{ chemin: TS, texte: "// un\nconst a = 1;\n" }]);
  assert.match(single.message, /^1 ligne de commentaire \(ligne 1\)/);
  const before = `${Array.from({ length: 9 }, (_, i) => `// note ${String(i)}`).join("\n")}\nconst a = 1;\n`;
  const after = `${before}// ajouté\n`;
  const read = (path) => (path === TS ? before : null);
  const [added] = controles.commentaires([{ chemin: TS, texte: after }], read);
  assert.equal(added.poids, 10);
  assert.equal(added.ligne, 11);
});

test("C-04 : un fichier mesuré et compté n'est analysé qu'une fois", () => {
  const typescriptPath = require.resolve("typescript");
  const typescript = require("typescript");
  let parses = 0;
  const spy = Object.create(typescript, {
    createSourceFile: {
      value: (...args) => {
        parses += 1;
        return typescript.createSourceFile(...args);
      },
    },
  });
  const saved = { ...require.cache };
  const barrier = path.join(__dirname, path.sep);
  for (const key of Object.keys(require.cache)) {
    if (key.startsWith(barrier)) delete require.cache[key];
  }
  const replacement = new module.constructor(typescriptPath);
  replacement.exports = spy;
  replacement.loaded = true;
  require.cache[typescriptPath] = replacement;
  try {
    const fresh = require("./controles.cjs");
    const files = [{ chemin: "packages/core/src/a.ts", texte: "// a\nexport const a = 1;\n" }];
    fresh.codeDuJeu(files);
    assert.equal(fresh.commentaires(files)[0].poids, 1);
  } finally {
    for (const key of Object.keys(require.cache)) delete require.cache[key];
    Object.assign(require.cache, saved);
  }
  assert.equal(parses, 1);
});
