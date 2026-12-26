const { test } = require("node:test");
const assert = require("node:assert/strict");
const { renvoisManquants } = require("./controles/decisions.cjs");
const { chercher, lire, ligne } = require("./decisions.cjs");

const adr = (numero, titre, entete = "", corps = "") => ({
  chemin: `docs/adr/${numero}-essai.md`,
  texte: `# ADR ${numero} — ${titre}\n\nDate : 2026-12-01 · État : acceptée\n\n${entete}\n\n## Contexte\n\n${corps}\n`,
});
const messages = (fichiers) => renvoisManquants(fichiers).map((e) => [e.regle, e.fichier]);

test("C-15 : une décision remplacée sans le dire est refusée", () => {
  const nouvelle = adr("0002", "La carte", "Remplace en partie l'ADR 0001 (le menu).");
  assert.deepEqual(messages([adr("0001", "Le menu"), nouvelle]), [
    ["C-15", "docs/adr/0001-essai.md"],
  ]);
  const ancienne = adr("0001", "Le menu", "Remplacé en partie par l'ADR 0002 : le menu.");
  assert.deepEqual(messages([ancienne, nouvelle]), []);
});

test("C-15 : toute la liste d'une phrase compte, même coupée par des retours à la ligne", () => {
  const entete =
    "Change l'ADR 0001 (point 4 :\nla carte, 1.5 fois) ; l'ADR 0002 et\n0003. Suit l'ADR 0004.";
  const anciennes = ["0001", "0002", "0003", "0004"].map((n) => adr(n, "Avant"));
  assert.deepEqual(
    messages([...anciennes, adr("0005", "Après", entete)]).map(([, fichier]) => fichier),
    ["docs/adr/0001-essai.md", "docs/adr/0002-essai.md", "docs/adr/0003-essai.md"],
  );
});

test("C-15 : les verbes au pluriel comptent, une phrase qui ne change rien ne compte pas", () => {
  const avant = adr("0001", "Avant");
  assert.equal(messages([avant, adr("0002", "B", "Elles remplacent l'ADR 0001.")]).length, 1);
  assert.equal(messages([avant, adr("0002", "B", "Ne change pas l'ADR 0001.")]).length, 0);
  assert.equal(messages([avant, adr("0002", "B", "Il ne change rien à l'ADR 0001.")]).length, 0);
  assert.equal(messages([avant, adr("0002", "B", "Remplacé par l'ADR 0001.")]).length, 0);
});

test("C-15 : seul l'en-tête compte, pour ce qui change comme pour le renvoi", () => {
  const avant = adr("0001", "Avant");
  assert.equal(messages([avant, adr("0002", "B", "", "Remplace l'ADR 0001.")]).length, 0);
  const renvoiTropBas = adr("0001", "Avant", "", "Remplacé par l'ADR 0002.");
  assert.equal(messages([renvoiTropBas, adr("0002", "B", "Remplace l'ADR 0001.")]).length, 1);
});

test("C-15 : une décision absente du dépôt ou plus récente n'est pas réclamée", () => {
  assert.deepEqual(messages([adr("0002", "B", "Remplace l'ADR 0001 et l'ADR 0002.")]), []);
});

test("C-15 : un ADR sans date ni état est refusé", () => {
  const sans = { chemin: "docs/adr/0001-essai.md", texte: "# ADR 0001 — Rien\n\n## Contexte\n" };
  assert.deepEqual(messages([sans]), [["C-15", "docs/adr/0001-essai.md"]]);
});

test("l'index dit ce qui est remplacé en entier et ce qui a seulement changé", () => {
  const decisions = lire([
    adr("0001", "Atlas", "Remplacé par l'ADR 0003 (le 19/12/2026) : tout l'écran."),
    adr("0002", "Le menu", "Remplacé en partie par l'ADR 0003 : le bouton."),
    adr("0003", "La charte", "Remplace l'ADR 0001 et, en partie, l'ADR 0002."),
  ]);
  assert.deepEqual(decisions.map(ligne), [
    "0001  2026-12-01  Atlas  [REMPLACÉE par 0003]",
    "0002  2026-12-01  Le menu  [changée par 0003]",
    "0003  2026-12-01  La charte",
  ]);
});

test("l'index cherche sans accents ni majuscules : le titre d'abord, puis le texte", () => {
  const decisions = lire([
    adr("0001", "La carte de l'Océan"),
    adr("0002", "Le menu", "", "On quitte l'océan par la carte."),
    adr("0003", "Le son"),
  ]);
  const { titres, textes } = chercher(decisions, ["ocean", "CARTE"]);
  assert.deepEqual(
    [titres, textes].map((liste) => liste.map((d) => d.numero)),
    [["0001"], ["0002"]],
  );
});
