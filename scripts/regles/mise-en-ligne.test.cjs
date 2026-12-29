const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const lire = (nom) =>
  fs.readFileSync(path.join(__dirname, "../..", nom), "utf8").replaceAll("\r\n", "\n");

test("B-08 : la mise en ligne pose la limite de comptes de visiteurs par adresse", () => {
  const bloc = lire("supabase/config.toml").split("[auth.rate_limit]\n")[1]?.split("\n[")[0];
  const limite = Number(/^anonymous_users = (\d+)$/m.exec(bloc ?? "")?.[1]);
  assert.ok(limite >= 1 && limite <= 100, `limite lue : ${String(limite)}`);

  const serveur = lire(".github/workflows/ci.yml").split(/^ {2}(?=deploy-server:)/m)[1] ?? "";
  const etape = serveur
    .split(/^ {6}- (?=name:)/m)
    .find((texte) => texte.startsWith("name: Limiter la création de comptes de visiteurs"));
  assert.ok(etape?.includes("supabase/config.toml"), "la limite posée n'est pas celle du fichier");
  assert.ok(etape.includes('{\\"rate_limit_anonymous_users\\": $wanted}'));
  assert.ok(etape.trimEnd().endsWith('test "$limit" = "$wanted"'));
});

test("B-08 : la passerelle vérifie le jeton avant la fonction du jeu", () => {
  const bloc = lire("supabase/config.toml").split("[functions.jeu]\n")[1]?.split("\n[")[0];
  assert.match(bloc ?? "", /^verify_jwt = true$/m);
});

test("F-15 : le poids compte le style et les scripts écrits dans la page", () => {
  const zlib = require("node:zlib");
  const { dansLaPage } = require("./poids.cjs");
  const pese = (texte) => zlib.gzipSync(texte, { level: 9 }).length;
  const page =
    "<style data-empty-page>a{color:red}</style><script data-empty-page>un();</script>" +
    '<script data-language>\ndeux();\n</script><script type="module" src="/assets/index-a.js"></script>';
  assert.equal(dansLaPage(page, "style"), pese("a{color:red}"));
  assert.equal(dansLaPage(page, "script"), pese("un();") + pese("\ndeux();\n"));
  assert.equal(dansLaPage("<body></body>", "style"), 0);
});
