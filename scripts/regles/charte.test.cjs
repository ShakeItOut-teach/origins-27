const { test } = require("node:test");
const assert = require("node:assert/strict");
const { MOTS_AU_PLUS, charteRangee, mots } = require("./controles/charte.cjs");
const { ecartsSansDette } = require("./index.cjs");

const numeros = Array.from({ length: 60 }, (_, rang) => `G-${String(rang + 1).padStart(2, "0")}`);
const regles = (liste) => liste.map((n) => `- **${n} — Toujours.** — _Gardien._`).join("\n");
const controles = (liste) => liste.map((n) => `- **${n}** — Gardien.`).join("\n");
const charte = (texte) => ({ chemin: "docs/identite/charte.md", texte });
const annexe = (nom, texte = "") => ({ chemin: `docs/identite/${nom}`, texte });
const RENVOI = "Lis `charte-controles.md`.\n\n";
const TENUE = [charte(RENVOI + regles(numeros)), annexe("charte-controles.md", controles(numeros))];
const dits = (fichiers) => charteRangee(fichiers).map((e) => `${e.fichier} : ${e.message}`);

test("F-14 : une charte complète et courte passe", () => {
  assert.deepEqual(dits(TENUE), []);
});

test("F-14 : la limite de mots tient, au mot près", () => {
  const debut = RENVOI + regles(numeros);
  const pleine = `${debut}\n\n${"mot ".repeat(MOTS_AU_PLUS - mots(debut))}`;
  assert.deepEqual(dits([charte(pleine), TENUE[1]]), []);
  const [ecart, ...reste] = charteRangee([charte(`${pleine} trop`), TENUE[1]]);
  assert.equal(ecart.regle, "F-14/charte");
  assert.match(ecart.message, /^6501 mots, 6500 au plus/);
  assert.deepEqual(reste, []);
});

test("F-14 : les traits d'un tableau et la ponctuation seule ne sont pas des mots", () => {
  assert.equal(mots("| `--night` | — |\n| --- | :-: |\nune espace : deux « mots »"), 5);
});

test("F-14 : une règle perdue, doublée ou inventée est refusée, dans la charte et ses contrôles", () => {
  const sans = numeros.filter((n) => n !== "G-14");
  assert.match(
    dits([charte(RENVOI + regles(sans)), TENUE[1]]).join(),
    /charte\.md : G-14 .* 0 fois/,
  );
  const double = regles([...numeros, "G-60"]);
  assert.match(dits([charte(RENVOI + double), TENUE[1]]).join(), /charte\.md : G-60 .* 2 fois/);
  const invente = regles([...numeros, "G-61"]);
  assert.match(dits([charte(RENVOI + invente), TENUE[1]]).join(), /G-61 n'est pas une règle/);
  const muette = annexe("charte-controles.md", controles(sans));
  assert.match(dits([TENUE[0], muette]).join(), /charte-controles\.md : G-14 .* 0 fois/);
});

test("F-14 : une annexe nommée existe, une annexe présente est nommée", () => {
  const perdue = charte(`${RENVOI}Lis \`charte-son.md\`.\n\n${regles(numeros)}`);
  assert.deepEqual(dits([perdue, TENUE[1]]), [
    "docs/identite/charte.md : l'annexe charte-son.md n'existe pas",
  ]);
  assert.match(
    dits([...TENUE, annexe("charte-oubliee.md")]).join(),
    /charte-oubliee\.md : la charte ne nomme pas/,
  );
});

test("F-14 : le chemin d'un ADR n'est pas pris pour une annexe, un nom accentué est reconnu", () => {
  const adr = "docs/adr/0138-charte-v3-l-interface-sombre-remplace-l-atlas.md";
  const citee = charte(`${RENVOI}Lis \`charte-écrans.md\` et \`${adr}\`.\n\n${regles(numeros)}`);
  assert.deepEqual(dits([citee, TENUE[1], annexe("charte-écrans.md")]), []);
});

test("F-14 : supprimer la charte ne supprime pas le contrôle", () => {
  const livre = { chemin: "docs/regles/interface.md", texte: "" };
  assert.ok(dits([livre]).some((dit) => /charte\.md : G-01 .* 0 fois/.test(dit)));
});

test("F-14 : le contrôle est branché dans `pnpm regles`", () => {
  const ecarts = ecartsSansDette([charte("vide"), TENUE[1]], "HEAD", [], []);
  assert.ok(ecarts.some((e) => e.regle === "F-14/charte"));
});
