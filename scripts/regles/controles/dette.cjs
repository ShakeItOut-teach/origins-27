// Le registre de dette : les écarts d'avant les règles, comptés un par un (C-02).
// Forme : { règle: { « fichier » ou « fichier › détail »: poids } }.
const { nommeEnEntier } = require("./depot.cjs");

const SEPARATEUR = " › ";

/** La ligne du registre où un écart est compté : son fichier, et son détail s'il en a un. */
const cleDe = (ecart) =>
  ecart.detail === undefined ? ecart.fichier : `${ecart.fichier}${SEPARATEUR}${ecart.detail}`;

const fichierDe = (cle) => cle.split(SEPARATEUR)[0];

/** Additionne les écarts par règle et par ligne de registre. */
function compter(ecarts) {
  const total = {};
  for (const ecart of ecarts) {
    total[ecart.regle] ??= {};
    total[ecart.regle][cleDe(ecart)] = (total[ecart.regle][cleDe(ecart)] ?? 0) + (ecart.poids ?? 1);
  }
  return total;
}

const trier = (objet) =>
  Object.fromEntries(Object.entries(objet).sort(([a], [b]) => a.localeCompare(b)));

/** Le registre tel qu'on l'écrit : trié, pour qu'un changement se lise ligne à ligne. */
function ranger(total) {
  return trier(
    Object.fromEntries(Object.entries(total).map(([regle, lignes]) => [regle, trier(lignes)])),
  );
}

/**
 * Compare ce qu'on mesure au registre de dette.
 * - plus que le registre : un écart nouveau, refusé ;
 * - moins que le registre : la dette a baissé, le registre doit le dire (`pnpm dette`).
 */
function comparerAuRegistre(ecarts, registre) {
  const mesure = compter(ecarts);
  const nouveaux = ecarts
    .map((ecart) => ({ ...ecart, permis: registre[ecart.regle]?.[cleDe(ecart)] ?? 0 }))
    .filter((ecart) => mesure[ecart.regle][cleDe(ecart)] > ecart.permis);
  const aRetirer = [];
  for (const [regle, lignes] of Object.entries(registre)) {
    for (const [cle, permis] of Object.entries(lignes)) {
      const reel = mesure[regle]?.[cle] ?? 0;
      if (reel < permis) aRetirer.push({ regle, cle, permis, reel });
    }
  }
  return { mesure, nouveaux, aRetirer };
}

const reglesOuvrables = ({ avant, apres, adrs, controlesAvant }) =>
  Object.keys(apres).filter(
    (regle) =>
      avant[regle] === undefined &&
      nommeEnEntier(adrs, regle) &&
      !controlesAvant.some((texte) => texte.includes(`"${regle}"`)),
  );

function detteQuiBaisse(avant, apres, fichier, ouvertes = {}) {
  const ecarts = [];
  for (const [regle, lignes] of Object.entries(apres)) {
    const base = avant[regle] ?? ouvertes[regle];
    for (const [cle, nombre] of Object.entries(lignes)) {
      const permis = base?.[cle];
      if (permis === undefined) {
        ecarts.push({ regle: "C-02", fichier, message: `dette ajoutée : ${regle} pour ${cle}` });
      } else if (nombre > permis) {
        const message = `dette augmentée : ${regle} pour ${cle} (${String(permis)} → ${String(nombre)})`;
        ecarts.push({ regle: "C-02", fichier, message });
      }
    }
  }
  return ecarts;
}

/** Le registre d'ESLint ({ fichier: { règle: { count } } }) dans la forme du nôtre. */
function registreEslint(texte) {
  const total = {};
  for (const [fichier, regles] of Object.entries(JSON.parse(texte))) {
    for (const [regle, { count }] of Object.entries(regles)) {
      total[regle] ??= {};
      total[regle][fichier] = count;
    }
  }
  return total;
}

module.exports = {
  comparerAuRegistre,
  compter,
  detteQuiBaisse,
  fichierDe,
  ranger,
  registreEslint,
  reglesOuvrables,
};
