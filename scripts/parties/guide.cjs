const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { auRepos, jusqua, parNom, toucherUn } = require("./joueur.cjs");
const { defautsDe, lirePetiteCellule } = require("./petite-cellule.cjs");
const { gardee } = require("./sauvegardes.cjs");

const ETAPES = path.join(__dirname, "../../packages/client/src/game/guideSteps.ts");
const PATIENCE_MS = 120_000;
const PAS_MS = 100;
const REPIT_MS = 400;
const TOUCHERS_MAX = 12;
const DERNIERS = 20;
const MARGE_PX = 2;
const GENE_MAX_MS = 3_000;
const VOYAGES = ["send", "marches", "harvest", "hunt", "raid"];
const ATTENTES_LUES = "essaiAttentesLues";
const MONTRE = ["[data-tuto-ring] .guide-word", ".guide-word[data-tuto-ring]", "[data-tuto-ring]"];
const SUIVANTE = parNom("guide-tip-next");
const PASSER = parNom("guide-tip-skip");

const dansLaTable = (motif) =>
  [...fs.readFileSync(ETAPES, "utf8").matchAll(motif)].map(([, id]) => id);
const chantiers = (suite) =>
  dansLaTable(/\bworks\("\w+", "([a-z]+)"/g).map((id) => `${id}-${suite}`);
const etapesDeLaTable = () => [
  ...dansLaTable(/^ {4}id: "([a-z-]+)"/gm),
  ...dansLaTable(/\bmeets\("([a-z-]+)"/g),
  ...chantiers("start"),
];

const REGARD = `(() => {
  const guide = document.querySelector("[data-guide]");
  if (guide === null) return null;
  const boite = (un) => {
    if (un === null || guide.contains(un)) return null;
    const { left, top, right, bottom } = un.getBoundingClientRect();
    return { left, top, right, bottom };
  };
  const cadre = document.querySelector("[data-tuto-ring]");
  const ligne = document.querySelector("[data-guide-lit]:not(.capsule-anywhere)");
  const astuce = guide.querySelector('${parNom("guide-tip")}');
  const { left, top, right, bottom } = guide.getBoundingClientRect();
  const boutons = [...guide.querySelectorAll("button")].map((un) => {
    const ici = un.getBoundingClientRect();
    return { left: ici.left, top: ici.top, right: ici.right, bottom: ici.bottom };
  });
  const phrase = guide.querySelector("p");
  const { lineHeight } = getComputedStyle(phrase);
  const attend = guide.classList.contains("is-wait");
  const maison = attend ? document.querySelector('.map-view:not([hidden]) ${parNom("map-home")}') : null;
  const fleche = attend ? document.querySelector('.map-view:not([hidden]) ${parNom("cut-marches")}') : null;
  const troupe = attend ? document.querySelector('.map-view:not([hidden]) .map-spot.is-aimed') : null;
  return {
    etape: guide.dataset.step,
    texte: guide.querySelector("p")?.textContent ?? guide.textContent,
    cadre: cadre?.dataset.testid ?? cadre?.className ?? null,
    heros: ligne?.dataset.hero ?? null,
    jauge: (() => {
      const barre = ligne?.querySelector("[aria-valuemax], progress, meter");
      return barre == null ? null : Number(barre.getAttribute("aria-valuemax") ?? barre.max);
    })(),
    astuce: astuce?.dataset.tip ?? null,
    attend,
    partir: guide.querySelector('${parNom("guide-leave")}') !== null,
    bande: guide.classList.contains("is-band") ? [left, top, right, bottom].map(Math.round).join() : null,
    lignes: Math.round(phrase.getBoundingClientRect().height / parseFloat(lineHeight)),
    bulle: [{ left, top, right, bottom }, ...boutons],
    montres: { cadre: boite(cadre), ligne: boite(ligne), maison: boite(maison), fleche: boite(fleche), troupe: boite(troupe) },
  };
})()`;

const seCroisent = (une, autre) =>
  Math.min(une.right, autre.right) - Math.max(une.left, autre.left) > MARGE_PX &&
  Math.min(une.bottom, autre.bottom) - Math.max(une.top, autre.top) > MARGE_PX;

const recouverts = (vu) =>
  Object.entries(vu.montres)
    .filter(([, boite]) => boite !== null && vu.bulle.some((une) => seCroisent(une, boite)))
    .map(([nom]) => nom);

function controlerBande(suivi, vu) {
  if (vu.bande === null) return;
  suivi.bande ??= vu.bande;
  if (vu.bande !== suivi.bande)
    throw new Error(`la bande a bougé à ${vu.etape} : ${suivi.bande} puis ${vu.bande}`);
  if (vu.lignes > 2) throw new Error(`« ${vu.texte} » prend ${String(vu.lignes)} lignes`);
}

const regarder = (page) => page.evaluate(auRepos(REGARD)).catch(() => null);

const cleDe = ({ etape, texte, cadre, heros }) => JSON.stringify([etape, texte, cadre, heros]);
const toucherMontre = (page, vu) =>
  toucherUn(page, MONTRE, false, {
    lire: REGARD,
    estLeMeme: (autre) => autre !== null && cleDe(autre) === cleDe(vu),
  });

async function controlerBilan(page, vu) {
  const partie = await jusqua(page, "la partie gardée", gardee);
  const aLui = partie.heroes.owned[vu.heros] !== undefined;
  const manque = /Plus que (\d+)/.exec(vu.texte);
  const ditPresque = /Plus qu/.test(vu.texte);
  const faux =
    ditPresque === aLui ||
    (manque !== null &&
      vu.jauge !== null &&
      Number(manque[1]) !== vu.jauge - partie.heroes.cells[vu.heros]);
  if (faux) {
    const etat = { heros: vu.heros, aLui, essences: partie.heroes.cells[vu.heros], sur: vu.jauge };
    throw new Error(`le bilan dit « ${vu.texte} », la partie dit ${JSON.stringify(etat)}`);
  }
}

async function attendre(page, suivi, vu) {
  if (suivi.attentes.has(vu.etape)) return;
  suivi.attentes.add(vu.etape);
  const rang = suivi.attentes.size;
  if (vu.astuce === null) throw new Error(`aucune astuce pendant ${vu.etape}`);
  if (suivi.astuces.has(vu.astuce)) throw new Error(`astuce déjà lue : ${vu.astuce}`);
  suivi.astuces.add(vu.astuce);
  await sleep(350);
  const pose = await regarder(page);
  if (pose?.attend === true && recouverts(pose).length > 0)
    throw new Error(`l'astuce de ${vu.etape} cache ${recouverts(pose).join(", ")}`);
  if (rang === 1) {
    if ((await toucherUn(page, [PASSER], false)) === null)
      throw new Error("« Passer » introuvable");
    await sleep(PAS_MS);
    const plie = await regarder(page);
    if (plie !== null && plie.etape === vu.etape && plie.attend && plie.astuce !== null)
      throw new Error("« Passer » n'a pas replié l'astuce");
  }
  if (rang === 2) {
    if ((await toucherUn(page, [SUIVANTE], false)) === null)
      throw new Error("« Lire une autre » introuvable");
    await sleep(PAS_MS);
    const autre = await regarder(page);
    if (autre === null || autre.astuce === null || autre.astuce === vu.astuce)
      throw new Error("« Lire une autre » ne montre pas d'autre astuce");
    suivi.astuces.add(autre.astuce);
  }
  await page.evaluate(`window.${ATTENTES_LUES}.add("${vu.etape}") && null`);
}

const suiviNeuf = () => ({
  bande: null,
  etapes: new Set(),
  attentes: new Set(),
  astuces: new Set(),
  bilans: [],
  journal: [],
});

async function suivreJusqua(page, suivi, quoi, atteint) {
  let limite = Date.now() + PATIENCE_MS;
  let meme = { cle: "", touchers: 0 };
  let caches = 0;
  let geneDepuis = null;
  while (Date.now() < limite) {
    if ((await page.evaluate(atteint).catch(() => false)) === true) return;
    const vu = await regarder(page);
    if (vu === null) {
      await sleep(PAS_MS);
      continue;
    }
    controlerBande(suivi, vu);
    if (!suivi.etapes.has(vu.etape)) limite = Date.now() + PATIENCE_MS;
    suivi.etapes.add(vu.etape);
    suivi.journal.push(`${String(Date.now() % 1_000_000)} ${vu.etape} ${vu.cadre} « ${vu.texte} »`);
    if (vu.partir) {
      const avant = suivi.journal.slice(-DERNIERS).join("\n");
      throw new Error(`« Continuer sans guide » à l'étape ${vu.etape}, sans erreur\n${avant}`);
    }
    if (vu.attend) {
      await attendre(page, suivi, vu);
      await sleep(PAS_MS);
      continue;
    }
    caches = recouverts(vu).length === 0 ? 0 : caches + 1;
    if (caches > 10) throw new Error(`« ${vu.texte} » cache ${recouverts(vu).join(", ")}`);
    const cle = cleDe(vu);
    if (cle !== meme.cle) meme = { cle, touchers: 0 };
    const defauts = defautsDe(await lirePetiteCellule(page));
    geneDepuis = defauts.length === 0 ? null : (geneDepuis ?? Date.now());
    if (geneDepuis !== null && Date.now() - geneDepuis > GENE_MAX_MS)
      throw new Error(`à ${vu.etape}, la petite cellule ${defauts.join(", ")}`);
    if (caches === 0 && geneDepuis === null && (await toucherMontre(page, vu)) !== null) {
      if (vu.heros !== null && !suivi.bilans.includes(vu.texte)) {
        await controlerBilan(page, vu);
        suivi.bilans.push(vu.texte);
      }
      meme.touchers += 1;
      if (meme.touchers > TOUCHERS_MAX)
        throw new Error(`à l'étape ${vu.etape}, toucher ${vu.cadre} ne fait pas avancer`);
      await sleep(REPIT_MS);
    }
    await sleep(PAS_MS);
  }
  await jusqua(page, quoi, atteint);
}

function exigerEtapes(voulues, vues) {
  const oubliees = voulues.filter((id) => !vues.has(id));
  if (oubliees.length > 0) throw new Error(`étapes jamais vues : ${oubliees.join(", ")}`);
}

const controlerFins = (suivis) =>
  exigerEtapes(chantiers("finish"), new Set(suivis.flatMap(({ etapes }) => [...etapes])));

function controlerSuivi({ etapes, attentes, bilans }) {
  exigerEtapes(etapesDeLaTable(), etapes);
  if (attentes.size !== 3) throw new Error(`${String(attentes.size)} attentes au lieu de 3`);
  if (bilans.length !== 2) throw new Error(`bilans du guide : ${bilans.join(" / ")}`);
  console.log(`  ${bilans.join("\n  ")}`);
}

module.exports = {
  ATTENTES_LUES,
  VOYAGES,
  controlerFins,
  controlerSuivi,
  suiviNeuf,
  suivreJusqua,
};
