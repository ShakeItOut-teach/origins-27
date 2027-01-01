const fs = require("node:fs");
const path = require("node:path");
const { serveSite } = require("../essais/site.cjs");
const { open } = require("../video/navigateur.cjs");
const { estLa, jusqua, ouvrirJoueur, parNom, toucherJusqua } = require("./joueur.cjs");
const sauvegardes = require("./sauvegardes.cjs");

const { appareilAvec, appareilNeuf, gardee } = sauvegardes;
const SITE = path.resolve(process.argv[2] ?? path.join(__dirname, "../../packages/client/dist"));
const SEULE = process.argv[3] ?? null;
const IMAGES = path.resolve("test-results/parties");
const PORT = 9561;
const TELEPHONE = { width: 390, height: 844, mobile: true };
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
const COFFRES = ["capsule-egg", "capsule-anywhere"];
const PREMIERS_PAS = ["Heroes", "Harvest", "Build"];
const jeuOuvert = `document.querySelector('main.page:not([data-tier="loading"])') !== null`;
const ecranSain = `!${estLa("crash-reload")} && !${estLa("empty-page")} && !${estLa("on-demand-failed")}
  && document.querySelector(".on-demand-failed") === null`;

const ouvre = (page, site, chemin) => page.call("Page.navigate", { url: `${site.base}${chemin}` });

const egal = (quoi, vu, voulu) => {
  if (JSON.stringify(vu) === JSON.stringify(voulu)) return;
  throw new Error(`${quoi} : ${JSON.stringify(vu)} au lieu de ${JSON.stringify(voulu)}`);
};

const tutosFaits = `(${JSON.stringify(PREMIERS_PAS)}).every((id) =>
  JSON.parse(localStorage.getItem("o27.tutos.v1") ?? "{}").done?.includes(id))`;

async function naitreEtRevenir({ page, site }) {
  await ouvre(page, site, "/?vitesse=60");
  await jusqua(page, "le jeu", jeuOuvert);
  const gestes = [...NAITRE, ...COFFRES].map(parNom);
  await toucherJusqua(page, {
    quoi: "les premiers pas du guide, finis",
    selecteurs: [...gestes, "[data-tuto-ring]", ...FERMER],
    atteint: tutosFaits,
    repit: 200,
  });
  await jusqua(page, "la mitochondrie construite", `${gardee}?.organelles.mitochondrion >= 1`);
  const avant = await page.evaluate(gardee);
  await ouvre(page, site, "/");
  await jusqua(page, "le jeu rouvert", `${jeuOuvert} && ${gardee}?.now > ${String(avant.now)}`);
  const apres = await page.evaluate(gardee);
  const reste = ({ seed, organelles, tier, heroes }) => [
    seed,
    organelles.mitochondrion,
    tier,
    Object.keys(heroes.owned).length,
  ];
  egal("la partie retrouvée", reste(apres), reste(avant));
  egal("la naissance rejouée", await page.evaluate(estLa("arrival-descend")), false);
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
  const ancienne = sauvegardes.exempleFige(moteur - 1);
  await ouvre(page, site, "/");
  await jusqua(page, "le jeu", `${jeuOuvert} && ${ecranSain}`);
  await jusqua(
    page,
    `la partie ${String(moteur - 1)} réécrite en ${String(moteur)}`,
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
const precedente = () => sauvegardes.exempleFige(sauvegardes.versionDuMoteur() - 1);

const PARTIES = {
  "naître, suivre le guide, recharger": { avant: () => appareilNeuf, jouer: naitreEtRevenir },
  "améliorer un organite": { avant: () => appareilAvec(courante(), 600), jouer: ameliorer },
  "ouvrir tous les onglets": { avant: () => appareilAvec(courante(), 60), jouer: toutOuvrir },
  "rouvrir une partie de la version d'avant": {
    avant: () => appareilAvec(precedente(), 60),
    jouer: rouvrirAncienne,
  },
  "serveur muet : le jeu le dit": { avant: () => appareilNeuf, jouer: serveurMuet },
};

async function jouer(nom, { avant, jouer: partie }, { navigateur, site }) {
  const debut = Date.now();
  const joueur = await ouvrirJoueur(navigateur, site, { taille: TELEPHONE, avant: avant() });
  let echec = null;
  try {
    await partie({ ...joueur, site });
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
