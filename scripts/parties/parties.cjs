const fs = require("node:fs");
const path = require("node:path");
const { serveSite } = require("../essais/site.cjs");
const { open } = require("../video/navigateur.cjs");
const { estLa, jusqua, ouvrirJoueur, parNom, toucherJusqua } = require("./joueur.cjs");
const {
  ATTENTES_LUES,
  VOYAGES,
  controlerFins,
  controlerSuivi,
  suiviNeuf,
  suivreJusqua,
} = require("./guide.cjs");
const sauvegardes = require("./sauvegardes.cjs");

const { appareilAvec, appareilNeuf, gardee } = sauvegardes;
const SITE = path.resolve(process.argv[2] ?? path.join(__dirname, "../../packages/client/dist"));
const SEULE = process.argv[3] ?? null;
const IMAGES = path.resolve("test-results/parties");
const PORT = 9561;
const TELEPHONE = { width: 390, height: 844, mobile: true };
const PETIT_TELEPHONE = { width: 375, height: 768, mobile: true };
const TAILLES_DU_GUIDE = [
  { width: 360, height: 740, mobile: true },
  { width: 412, height: 766, mobile: true },
  { width: 412, height: 680, mobile: true },
  { width: 1280, height: 800, mobile: false },
];
const RESEAU_COUPE = ["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"];
const SUR_LINUX = ["--no-sandbox", "--disable-dev-shm-usage"];

const FERMER = [
  parNom("tuto-got-it"),
  parNom("combat-card-next"),
  `[role=dialog] ${parNom("glyph-close")}`,
  `dialog[open] ${parNom("glyph-close")}`,
  "[role=dialog] .button",
];
const NAITRE = ["arrival-descend", "arrival-skip", "opening-start", "guide-welcome-follow"];
const REPERES = ["ribosome-start", "send", "chests", "march"];
const jeuOuvert = `document.querySelector('main.page:not([data-tier="loading"])') !== null`;
const LENT = "essai.lent";
const ralentir = (lent) => `sessionStorage.setItem("${LENT}", "${lent ? "10" : "1"}")`;
const horlogeDuGuide = `(() => {
  const frein = Number(sessionStorage.getItem("${LENT}") ?? "1");
  const vraie = Date.now.bind(Date);
  const lues = new Set();
  window.${ATTENTES_LUES} = lues;
  let avant = vraie();
  let jeu = avant;
  const arretee = () => {
    const guide = document.querySelector("[data-guide]");
    const ici = guide?.dataset.step;
    if (!${JSON.stringify(VOYAGES)}.includes(ici)) return false;
    return !guide.classList.contains("is-wait") || !lues.has(ici);
  };
  Date.now = () => {
    const maintenant = vraie();
    if (!arretee()) jeu += (maintenant - avant) / frein;
    avant = maintenant;
    return Math.round(jeu);
  };
})()`;
const ecranSain = `!${estLa("crash-reload")} && !${estLa("empty-page")} && !${estLa("on-demand-failed")}
  && document.querySelector(".on-demand-failed") === null`;

const ouvre = (page, site, chemin) => page.call("Page.navigate", { url: `${site.base}${chemin}` });

const egal = (quoi, vu, voulu) => {
  if (JSON.stringify(vu) === JSON.stringify(voulu)) return;
  throw new Error(`${quoi} : ${JSON.stringify(vu)} au lieu de ${JSON.stringify(voulu)}`);
};

const etape = `document.querySelector("[data-guide]")?.dataset.step`;
const guideFini = `JSON.parse(localStorage.getItem("o27.guide.v1") ?? "{}").on === false`;

async function toucherAilleurs(page) {
  const ailleurs = [parNom("slot-nucleus"), parNom("table-nucleus")];
  await toucherJusqua(page, {
    quoi: "la petite cellule qui remue, touchée ailleurs",
    selecteurs: ailleurs,
    atteint: `document.querySelector("[data-guide][data-tuto-shake]") !== null`,
  });
  egal("la fiche du Noyau", await page.evaluate(estLa("sheet-action")), false);
}

async function naitreEtRevenir({ page, site }) {
  await ouvre(page, site, "/?vitesse=60");
  await jusqua(page, "le jeu", jeuOuvert);
  await toucherJusqua(page, {
    quoi: "la première étape du guide",
    selecteurs: NAITRE.map(parNom),
    atteint: `${etape} === "mitochondrion-start"`,
    repit: 200,
  });
  await toucherAilleurs(page);
  const suivi = suiviNeuf();
  for (const repere of REPERES) {
    await suivreJusqua(page, suivi, `le guide à l'étape ${repere}`, `${etape} === "${repere}"`);
    await page.evaluate(ralentir(repere === "send"));
    await ouvre(page, site, "/?vitesse=60");
    await jusqua(page, `${repere} retrouvée`, `${jeuOuvert} && ${etape} === "${repere}"`);
  }
  await suivreJusqua(page, suivi, "la première chasse du guide", `${etape} === "hunt"`);
  await suivreJusqua(page, suivi, "le guide fini", guideFini);
  controlerSuivi(suivi);
  const avant = await page.evaluate(gardee);
  const { organelles, counters, mutations, firstRaidDone } = avant;
  egal("aucun gène choisi par le guide", mutations.length, 0);
  egal(
    "les premiers pas joués",
    [organelles.symbiosome, counters.huntsWon, firstRaidDone],
    [1, 1, true],
  );
  await ouvre(page, site, "/");
  await jusqua(page, "le jeu rouvert", `${jeuOuvert} && ${gardee}?.now > ${String(avant.now)}`);
  const apres = await page.evaluate(gardee);
  const reste = ({ seed, organelles: batis, tier, heroes }) => [
    seed,
    batis.mitochondrion,
    tier,
    Object.keys(heroes.owned).length,
  ];
  egal("la partie retrouvée", reste(apres), reste(avant));
  egal("la naissance rejouée", await page.evaluate(estLa("arrival-descend")), false);
  egal("le guide rejoué", await page.evaluate(estLa("guide")), false);
}

async function guiderPartout({ navigateur }) {
  const suivis = [];
  const suivre = async (taille) => {
    const site = await serveSite(SITE);
    const avant = `${appareilNeuf};${ralentir(true)};${horlogeDuGuide}`;
    const { page, pannes } = await ouvrirJoueur(navigateur, site, { taille, avant });
    await page.call("Emulation.setFocusEmulationEnabled", { enabled: true });
    const nom = `${String(taille.width)} × ${String(taille.height)}`;
    try {
      await ouvre(page, site, "/?vitesse=60");
      await jusqua(page, "le jeu", jeuOuvert);
      await toucherJusqua(page, {
        quoi: "la première étape du guide",
        selecteurs: NAITRE.map(parNom),
        atteint: `${etape} === "mitochondrion-start"`,
        repit: 200,
      });
      const suivi = suiviNeuf();
      suivis.push(suivi);
      await suivreJusqua(page, suivi, "le guide fini", guideFini);
      controlerSuivi(suivi);
      if (pannes.length > 0) throw new Error(pannes.join("\n"));
      return null;
    } catch (erreur) {
      fs.mkdirSync(IMAGES, { recursive: true });
      const image = `guide-${String(taille.width)}-${String(taille.height)}.jpg`;
      fs.writeFileSync(path.join(IMAGES, image), await page.shot());
      return `${nom} : ${erreur.message}`;
    } finally {
      await page.close();
      site.close();
    }
  };
  const echecs = (await Promise.all(TAILLES_DU_GUIDE.map(suivre))).filter((un) => un !== null);
  if (echecs.length > 0) throw new Error(echecs.join("\n"));
  controlerFins(suivis);
}

async function ameliorer({ page, site }) {
  const avant = sauvegardes.exempleFige(sauvegardes.versionDuMoteur()).organelles.nursery;
  await ouvre(page, site, "/");
  await jusqua(page, "le jeu", jeuOuvert);
  await toucherJusqua(page, {
    quoi: "le centrosome, un niveau de plus",
    selecteurs: [parNom("sheet-action"), parNom("slot-nursery"), ...FERMER, parNom("tab-cell")],
    atteint: `${gardee}?.organelles.nursery > ${String(avant)}`,
  });
}

const visibles = (debut) => `[...document.querySelectorAll('[data-testid^="${debut}"]')]
  .filter((un) => un.getAttribute("role") === "tab" && un.checkVisibility())
  .map((un) => un.dataset.testid)`;
const choisi = (nom) =>
  `document.querySelector('${parNom(nom)}')?.getAttribute("aria-selected") === "true"`;

async function toutOuvrir({ page, site }) {
  await ouvre(page, site, "/");
  await jusqua(page, "le jeu", jeuOuvert);
  const onglets = await jusqua(
    page,
    "les onglets",
    `((noms) => noms.length > 0 && noms)(${visibles("tab-")})`,
  );
  let ecrans = 0;
  for (const onglet of onglets) {
    await toucherJusqua(page, {
      quoi: onglet,
      selecteurs: [parNom(onglet), ...FERMER],
      atteint: choisi(onglet),
    });
    await jusqua(page, `${onglet} sans panne`, ecranSain);
    for (const rubrique of await page.evaluate(visibles("rubric-"))) {
      await toucherJusqua(page, {
        quoi: rubrique,
        selecteurs: [parNom(rubrique), ...FERMER],
        atteint: choisi(rubrique),
      });
      await jusqua(page, `${rubrique} sans panne`, ecranSain);
      ecrans += 1;
    }
  }
  console.log(`  ${String(onglets.length)} onglets, ${String(ecrans)} rubriques`);
  if (onglets.length < 5) throw new Error(`trop peu d'onglets : ${onglets.join(", ")}`);
}

async function rouvrirAncienne({ page, site }) {
  const moteur = sauvegardes.versionDuMoteur();
  const ancienne = sauvegardes.exempleAvant(moteur);
  await ouvre(page, site, "/");
  await jusqua(page, "le jeu", `${jeuOuvert} && ${ecranSain}`);
  await jusqua(
    page,
    `la partie ${String(ancienne.version)} réécrite en ${String(moteur)}`,
    `${gardee}?.version === ${String(moteur)}`,
  );
  const garde = ({ seed, tier, seasonStart }) => ({ seed, tier, seasonStart });
  egal("la partie d'avant", garde(await page.evaluate(gardee)), garde(ancienne));
}

async function serveurMuet({ page, site, pannes }) {
  await ouvre(page, site, "/");
  await jusqua(page, "« Le jeu ne répond pas »", `${estLa("silent")} && ${estLa("crash-reload")}`);
  const attendues = pannes.filter((une) => /503.*\/serveur-coupe\//.test(une));
  if (attendues.length === 0) throw new Error("le jeu n'a pas cherché son serveur");
  pannes.splice(0, pannes.length, ...pannes.filter((une) => !attendues.includes(une)));
}

const courante = () => sauvegardes.exempleFige(sauvegardes.versionDuMoteur());
const precedente = () => sauvegardes.exempleAvant(sauvegardes.versionDuMoteur());

const PARTIES = {
  "naître, suivre tout le guide, recharger": {
    avant: () => `${appareilNeuf};${horlogeDuGuide}`,
    jouer: naitreEtRevenir,
    taille: PETIT_TELEPHONE,
  },
  "suivre le guide à quatre tailles d'écran": { avant: () => appareilNeuf, jouer: guiderPartout },
  "améliorer un organite": { avant: () => appareilAvec(courante(), 600), jouer: ameliorer },
  "ouvrir tous les onglets": { avant: () => appareilAvec(courante(), 60), jouer: toutOuvrir },
  "rouvrir une partie de la version d'avant": {
    avant: () => appareilAvec(precedente(), 60),
    jouer: rouvrirAncienne,
  },
  "serveur muet : le jeu le dit": { avant: () => appareilNeuf, jouer: serveurMuet },
};

async function jouer(nom, { avant, jouer: partie, taille = TELEPHONE }, { navigateur, site }) {
  const debut = Date.now();
  const joueur = await ouvrirJoueur(navigateur, site, { taille, avant: avant() });
  let echec = null;
  try {
    await partie({ ...joueur, site, navigateur });
    if (joueur.pannes.length > 0) throw new Error("des erreurs dans la console");
  } catch (erreur) {
    echec = erreur;
  }
  const duree = ((Date.now() - debut) / 1000).toFixed(0);
  console.log(`${echec === null ? "✓" : "✗"} ${nom} (${duree} s)`);
  if (echec !== null) {
    fs.mkdirSync(IMAGES, { recursive: true });
    const image = path.join(IMAGES, `${nom.replace(/[^\p{L}]+/gu, "-")}.jpg`);
    fs.writeFileSync(image, await joueur.page.shot());
    console.error([echec.message, ...joueur.pannes].join("\n"));
    console.log(`::error title=Partie jouée : ${nom}::${echec.message.split("\n")[0]}`);
  }
  await joueur.page.call("Storage.clearDataForOrigin", {
    origin: site.base,
    storageTypes: "all",
  });
  await joueur.page.close();
  return echec === null;
}

async function principal() {
  if (!fs.existsSync(path.join(SITE, "index.html"))) {
    throw new Error(`Aucun site construit dans ${SITE} : lance d'abord pnpm build.`);
  }
  const site = await serveSite(SITE);
  const drapeaux = process.platform === "linux" ? [...RESEAU_COUPE, ...SUR_LINUX] : RESEAU_COUPE;
  const navigateur = await open(PORT, drapeaux);
  const resultats = [];
  try {
    for (const [nom, partie] of Object.entries(PARTIES)) {
      if (SEULE !== null && !nom.includes(SEULE)) continue;
      resultats.push(await jouer(nom, partie, { navigateur, site }));
    }
  } finally {
    await navigateur.close();
    site.close();
  }
  if (resultats.length === 0 || resultats.includes(false)) process.exit(1);
}

principal().catch((erreur) => {
  console.error(erreur);
  process.exit(1);
});
