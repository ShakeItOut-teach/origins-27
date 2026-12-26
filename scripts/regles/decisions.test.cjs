const { test } = require("node:test");
const assert = require("node:assert/strict");
const { renvoisManquants } = require("./controles/decisions.cjs");
const { chercher, lire, ligne } = require("./decisions.cjs");
const { ecartsSansDette } = require("./index.cjs");

const adr = (numero, titre, entete = "", corps = "") => ({
  chemin: `docs/adr/${numero}-essai.md`,
  texte: `# ADR ${numero} — ${titre}\n\nDate : 2026-12-01 · État : acceptée\n\n${entete}\n\n## Contexte\n\n${corps}\n`,
});
const messages = (fichiers) => renvoisManquants(fichiers).map((e) => [e.regle, e.fichier]);
const reclames = (entete, numero = "0009") =>
  messages([...["0001", "0002", "0003"].map((n) => adr(n, "Avant")), adr(numero, "B", entete)]).map(
    ([, fichier]) => fichier.slice(9, 13),
  );
const marques = (fichiers) =>
  lire(fichiers).map((d) =>
    ligne(d)
      .replace(/^(\d{4})[^[]*/, "$1 ")
      .trim(),
  );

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

test("C-15 : une décision absente du dépôt, ou l'ADR lui-même, n'est pas réclamée", () => {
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

test("C-15 : une décision de numéro plus grand, changée par un ADR de numéro plus petit, est réclamée et marquée dans l'index", () => {
  const avant = adr("0001", "A", "Change en partie l'ADR 0002 (le prix).");
  assert.deepEqual(messages([avant, adr("0002", "B")]), [["C-15", "docs/adr/0002-essai.md"]]);
  assert.deepEqual(marques([avant, adr("0002", "B")]), ["0001", "0002 [changée par 0001]"]);
  const chaine = adr("0001", "A", "La liste de l'ADR 0002 remplace celle-ci.");
  assert.deepEqual(messages([chaine, adr("0002", "B")]), []);
  const sujet = adr("0001", "A", "L'ADR 0002 change le point 6.");
  assert.deepEqual(messages([sujet, adr("0002", "B")]), []);
  const plusLoin = adr("0001", "A", "Un lien et un QR code remplacent le nom (ADR 0002).");
  assert.deepEqual(messages([plusLoin, adr("0002", "B")]), []);
});

test("l'index lit aussi « la liste de l'ADR N remplace celle-ci »", () => {
  const ancienne = adr("0001", "A", "La liste « À préciser » de l'ADR 0002 remplace celle-ci.");
  assert.deepEqual(marques([ancienne, adr("0002", "B")]), ["0001 [changée par 0002]", "0002"]);
});

test("C-15 : une liste après une ligne vide compte", () => {
  assert.deepEqual(
    reclames("Cet ADR remplace :\n\n- l'ADR 0001, son prix ;\n- l'ADR 0002, sa place."),
    ["0001", "0002"],
  );
});

test("C-15 : un ADR complété ou suivi dans la même phrase n'est pas réclamé", () => {
  assert.deepEqual(reclames("Complète l'ADR 0001 ; change l'ADR 0002."), ["0002"]);
  assert.deepEqual(reclames("Change l'ADR 0002, précise l'ADR 0001 et suit l'ADR 0003."), ["0002"]);
  assert.deepEqual(reclames("Change « le prix. » L'ADR 0001 reste."), []);
  assert.deepEqual(reclames("Change le prix. `prix` vient de l'ADR 0001."), []);
});

test("C-15 : une négation ne réclame rien, sauf « ne … que »", () => {
  assert.deepEqual(reclames("Ne change aucune règle de l'ADR 0001."), []);
  assert.deepEqual(reclames("Il ne change ni l'ADR 0001 ni l'ADR 0002."), []);
  assert.deepEqual(reclames("Cela ne change en rien l'ADR 0001."), []);
  assert.deepEqual(reclames("Il ne remplace plus l'ADR 0001."), []);
  assert.deepEqual(reclames("Ne change que l'ADR 0001."), ["0001"]);
  assert.deepEqual(reclames("Ne change pas l'ADR 0001 mais change l'ADR 0002."), ["0002"]);
});

test("C-15 : un numéro collé par un tiret (« ADR-0001 ») compte, comme changement et comme renvoi", () => {
  assert.deepEqual(reclames("Remplace l'ADR-0001."), ["0001"]);
  const ancienne = adr("0001", "A", "Remplacé par l'ADR-0009.");
  assert.deepEqual(messages([ancienne, adr("0009", "B", "Remplace l'ADR 0001.")]), []);
});

test("l'index ne compte pas un ADR cité entre parenthèses", () => {
  const ancienne = adr("0001", "A", "Remplacé en partie par l'ADR 0002 : le héros (ADR 0003).");
  assert.deepEqual(
    marques([ancienne, adr("0002", "B"), adr("0003", "C")])[0],
    "0001 [changée par 0002]",
  );
});

test("C-15 : le remplacé entre parenthèses est réclamé, un verbe entre parenthèses ne trompe pas", () => {
  assert.deepEqual(reclames("Remplace l'identité « Atlas » (ADR 0001)."), ["0001"]);
  assert.deepEqual(reclames("Remplace l'ADR 0001 (le menu, déjà remplacé) et l'ADR 0002."), [
    "0001",
    "0002",
  ]);
});

test("l'index marque un lien dit par le seul ancien, ou par le seul nouveau, « modifié » compris", () => {
  const parLAncien = [adr("0001", "A", "Modifiée par l'ADR 0002 : le prix."), adr("0002", "B")];
  const parLeNouveau = [adr("0001", "A"), adr("0002", "B", "Modifie l'ADR 0001 (le prix).")];
  assert.equal(marques(parLAncien)[0], "0001 [changée par 0002]");
  assert.equal(marques(parLeNouveau)[0], "0001 [changée par 0002]");
  assert.deepEqual(messages(parLeNouveau), [["C-15", "docs/adr/0001-essai.md"]]);
});

test("l'index sépare ce qui remplace de ce qui change, quelle que soit la forme", () => {
  const suites = [adr("0002", "B", "Change l'ADR 0001."), adr("0003", "C")];
  const formes = ["**Remplacé par l'ADR 0003** : tout.", "> Remplacé par l'ADR 0003 : tout."];
  for (const forme of formes) {
    assert.equal(
      marques([adr("0001", "A", forme), ...suites])[0],
      "0001 [REMPLACÉE par 0003 ; changée par 0002]",
    );
  }
  const parLEtat = adr("0001", "A");
  parLEtat.texte = parLEtat.texte.replace("acceptée", "remplacée par l'ADR 0003");
  assert.equal(marques([parLEtat, adr("0003", "C")])[0], "0001 [REMPLACÉE par 0003]");
});

test("l'index cherche sans ligature ni forme d'apostrophe", () => {
  const decisions = lire([adr("0001", "Le cœur de l'océan"), adr("0002", "Le son")]);
  for (const mot of ["coeur", "cœur", "l'océan", "l’océan"]) {
    assert.deepEqual(
      chercher(decisions, [mot]).titres.map((d) => d.numero),
      ["0001"],
    );
  }
});

test("l'index cherche en début de mot : « écarte » n'est pas « carte », « cartes » l'est", () => {
  const decisions = lire([adr("0001", "On écarte le menu"), adr("0002", "Les cartes (neuves)")]);
  assert.deepEqual(
    chercher(decisions, ["carte"]).titres.map((d) => d.numero),
    ["0002"],
  );
  assert.equal(chercher(decisions, ["(neuves"]).titres.length, 1);
  assert.equal(chercher(decisions, ["demi-carte"]).titres.length, 0);
});

test("C-15 : `pnpm regles` lance le contrôle des renvois", () => {
  const fichiers = [adr("0001", "A"), adr("0002", "B", "Remplace l'ADR 0001.")];
  const ecarts = ecartsSansDette(fichiers, "HEAD", [], []);
  assert.deepEqual(
    ecarts.map((e) => [e.regle, e.fichier]),
    [["C-15", "docs/adr/0001-essai.md"]],
  );
});
