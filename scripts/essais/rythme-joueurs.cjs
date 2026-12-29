const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const LANG = process.argv[4] ?? "fr";
const ONLY = process.argv[5] ?? null;
const PORT = 9479;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];

const COUNTED = {
  ...{ premier: "2027-01-03", dernier: "2027-01-09", comptes: 128, absents: 45 },
  nouveaux: 12,
  ...{ pauses: [1, 3, 9, 21, 37], peu: 22, egaux: [81, 19, 4, 2], heures: [103, 20, 4, 1] },
};
const STATS = {
  ...{ joueurs: 214, comptesLies: 61, actifsAujourdhui: 74, actifs7Jours: 128, installes: 33 },
  ...{ jours: [], retention: [], paliers: [], ordres: [], appareils: [], langues: [], sources: [] },
  avis: { nombre: 0, moyenne: null, derniers: [] },
};

const SCENES = {
  attente: { word: "attente", says: { fr: /Lecture en cours…/, en: /Loading…/ } },
  debut: {
    answer: { attendu: "2027-01-04" },
    says: { fr: /à partir du 4 janvier\./, en: /First figures from 4 January\./ },
  },
  vide: {
    answer: { ...COUNTED, comptes: 0 },
    says: { fr: /Personne n’a joué du 3 janvier/, en: /Nobody played from 3 January/ },
  },
  panne: {
    word: "panne",
    says: { fr: /Pas de réponse du serveur/, en: /No answer from the server/ },
    has: "names-retry",
  },
  "panne-puis-chiffres": {
    ...{ word: "panne", answer: COUNTED, press: "names-retry" },
    says: { fr: /128 comptes ont joué/, en: /128 accounts played/ },
    has: "rhythm-played",
  },
  chiffres: {
    answer: COUNTED,
    says: { fr: /128 comptes ont joué/, en: /128 accounts played/ },
    has: "rhythm-played",
  },
  "page-legale": {
    legal: true,
    says: { fr: /effacé au bout de 30 jours/, en: /deleted after 30 days/ },
  },
  nouveautes: {
    news: true,
    says: { fr: /garde 30 jours un résumé/, en: /for 30 days, the game keeps a summary/ },
  },
};

const server = ({ word = "", answer = null }) => `(() => {
  const real = window.fetch.bind(window);
  let word = ${JSON.stringify(word)};
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const answers = {
    triche: () => json({}, 403),
    stats: (body) => {
      if (body.rythmes !== true) return json({ stats: ${JSON.stringify(STATS)} });
      if (word === "attente") return new Promise(() => undefined);
      if (word === "panne") {
        word = "";
        return json({ error: "server" }, 500);
      }
      return json({ rythmes: ${JSON.stringify(answer)} });
    },
  };
  window.fetch = (input, init) => {
    const path = /jeu\\/(\\w+)$/.exec(String(input?.url ?? input))?.[1];
    return answers[path] ? answers[path](init?.body ? JSON.parse(init.body) : {}) : real(input, init);
  };
})();`;

const problems = (id) => `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  for (const one of document.querySelectorAll('${byId(id)} :is(h3, h4, p, li, span, button)')) {
    const box = one.getBoundingClientRect();
    const name = one.textContent.slice(0, 24);
    if (box.right > innerWidth + 0.5 || box.left < -0.5) found.push(name + " sort de l'écran");
    if (one.scrollWidth > one.clientWidth + 1 && one.tagName !== "SPAN") found.push(name + " coupé");
    if (one.tagName === "BUTTON" && box.height < 43.5) found.push(name + " : " + String(box.height));
  }
  return found;
})()`;

async function seen(page, id) {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (await page.evaluate(`document.querySelector('${byId(id)}') !== null`)) return true;
    await sleep(250);
  }
  return false;
}

async function play(page, scene, visit) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  await page.before(
    stub({
      ...{ lang: LANG, visit, page: { ...PAGE, friends: [] }, word: null, local: NO_TUTORIAL },
      told: {},
    }),
  );
  await page.before(server(scene));
  await load(page, `${BASE}/`);
  await sleep(2500);
  const isStats = scene.legal !== true && scene.news !== true;
  const block = isStats ? "stats-rhythm" : scene.news === true ? "updates" : "legal";
  const entry = `menu-${isStats ? "stats" : block}`;
  for (const id of ["account-open", "account-tab-settings", entry, block]) {
    if (!(await seen(page, id))) return [`${id} n'est jamais là`];
    if (id !== block) await touch(page, byId(id));
  }
  if (scene.press !== undefined) await touch(page, byId(scene.press));
  await page.evaluate(
    scene.legal === true
      ? `[...document.querySelectorAll("h3")].find((one) => /triche|cheating/.test(one.textContent)).scrollIntoView({ block: "start" })`
      : `document.querySelector('${byId(block)}').scrollIntoView({ block: "start" })`,
  );
  await sleep(300);
  const found = isStats ? await page.evaluate(problems(block)) : [];
  const text = await page.evaluate("document.body.innerText");
  if (!scene.says[LANG].test(text)) found.push(`absent : ${String(scene.says[LANG])}`);
  if (
    scene.has !== undefined &&
    !(await page.evaluate(`document.querySelector('${byId(scene.has)}') !== null`))
  )
    found.push(`${scene.has} manque`);
  return found;
}

async function main() {
  const states = await makeStates();
  const visit = states.build(9);
  await states.close();
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const played = Object.entries(SCENES).filter(([name]) => ONLY === null || ONLY === name);
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const [name, scene] of played)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const found = await play(page, scene, visit);
        const folder = OUT === null ? null : path.resolve(OUT);
        await shoot(page, folder, size, `${LANG}-${name}`);
        if (name === "chiffres") {
          await page.evaluate(
            `document.querySelector('${byId("rhythm-played")}').scrollIntoView({ block: "end" })`,
          );
          await sleep(300);
          await shoot(page, folder, size, `${LANG}-${name}-suite`);
        }
        if (found.length > 0) console.log(`${name} ${String(size.width)} : ${found.join(" ; ")}`);
        wrong += found.length;
        await page.close();
      }
  });
  console.log(`${String(played.length)} état(s), ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
