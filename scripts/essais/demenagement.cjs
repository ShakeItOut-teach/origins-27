const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { makeStates } = require("./amis-serveur.cjs");
const { CUT_OFF, NEW, OLD, createWorld, plug } = require("./demenagement-serveur.cjs");
const { NOTE, alone, back, byId, key, noteWrong, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:4173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const LANGS = process.argv[5] === undefined ? ["fr", "en"] : [process.argv[5]];
const PORT = 9481;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];
const MINUTE = 60_000;
const SESSION = "o27.session.v1";
const PASSAGE = "o27.passage.v1";
const REFUSED = JSON.stringify({ access: "X", refresh: "inconnu" });
const DEAD = "#error_code=otp_expired";
const GAME = 'main.page:not([data-tier="loading"])';

const WAIT = byId("address-wait");
const RETRY = byId("address-retry");
const MOVED = byId("address.moved.text");
const STAY = byId("address.stay.text");
const LINK = byId("link-arrival");
const LOST = byId("session-lost");
const WAITS = byId("session-lost-moving");
const CROWDED = byId("crowded");
const SILENT = byId("silent");
const GONE = byId("passage-gone");
const READY = byId("passage-ready");
const NO_WAY_OUT = { misses: [byId("address-continue"), GAME] };

const depart = async (t, fate) => {
  t.taking(fate);
  await t.go(OLD);
};
const noted = async (t) => {
  await depart(t, "cut");
  await t.see([RETRY], { host: NEW });
  t.taking("open");
};

const given = (fake) => ({
  ...{ step: "give", receipt: "A".repeat(43), code: "47291836", session: fake.player(true, 12) },
  ...{ until: Date.now() + 14 * MINUTE, guest: null },
});

const SCENES = {
  "01-attente": async (t) => {
    await depart(t, "hold");
    await t.shot("", [WAIT], { host: NEW });
  },
  "02-en-route": async (t) => {
    await depart(t, "lose");
    await t.shot("", [RETRY], { host: NEW, ...NO_WAY_OUT });
  },
  "03-reessayer-muet": async (t) => {
    await noted(t);
    t.taking("hold");
    await t.leaving(() => touch(t.page, RETRY));
    await t.shot("attente", [WAIT], { host: NEW });
    await t.shot("fenetre", [RETRY], { host: NEW, ...NO_WAY_OUT });
  },
  "04-fermer-repose-la-question": async (t) => {
    await noted(t);
    t.taking("cut");
    await t.leaving(() => t.page.press(key("Escape", 27)));
    await t.shot("echap", [RETRY], { host: NEW, ...NO_WAY_OUT });
    await t.leaving(() => t.page.tapAt(t.size.width / 2, 24));
    await t.shot("voile", [RETRY], { host: NEW, ...NO_WAY_OUT });
  },
  "05-code-renvoye": async (t) => {
    await noted(t);
    t.expireMove();
    t.taking("cut");
    await t.go(OLD);
    await t.shot("fenetre", [RETRY], { host: NEW, ...NO_WAY_OUT });
    t.taking("hold");
    await t.leaving(() => touch(t.page, RETRY));
    await t.shot("reessayer", [WAIT], { host: NEW });
  },
  "06-arrivee": async (t) => {
    await noted(t);
    await t.leaving(() => touch(t.page, RETRY));
    await t.shot("fenetre", [MOVED, GAME], { host: NEW });
    await touch(t.page, byId("address-continue"));
    await t.shot("jeu", [GAME], { host: NEW, misses: [MOVED] });
  },
  "07-autre-partie-ici": {
    there: (fake) => ({ [SESSION]: JSON.stringify(fake.player(true, 30)) }),
    run: async (t) => {
      await t.go(OLD);
      await t.shot("", [byId("address.failed.conflict"), byId("address-back")], { host: NEW });
    },
  },
  "08-trop-tard": async (t) => {
    await noted(t);
    t.later(6 * MINUTE);
    await t.leaving(() => touch(t.page, RETRY));
    await t.shot("", [byId("address.failed.expired"), byId("address-back")], { host: NEW });
  },
  "09-session-perdue": {
    there: () => ({ [SESSION]: REFUSED }),
    run: async (t) => {
      await t.go(NEW);
      await t.shot("temoin", [LOST], { host: NEW, misses: [WAITS] });
      await t.go(OLD);
      await t.shot("demenagement-attend", [LOST, WAITS], { host: NEW });
      await t.page.tapAt(100, 12);
      await back(t.page);
      t.problems.push(...noteWrong(await t.page.evaluate(NOTE)));
      await t.shot("retour", [LOST, WAITS], { host: NEW });
      await touch(t.page, byId("session-lost-new"));
      await t.shot("confirmer", [byId("session-lost-yes"), WAITS], { host: NEW });
    },
  },
  "10-morceau-absent": async (t) => {
    t.world.files.AddressMoveSheet = "hold";
    await depart(t, "cut");
    await t.shot("attente", [byId("on-demand-wait")], { host: NEW });
    t.world.files.AddressMoveSheet = "cut";
    await t.go(NEW);
    await t.shot("panne", [byId("on-demand-failed")], { host: NEW });
    await t.page.press(key("Escape", 27));
    await sleep(500);
    await t.shot("apres-echap", [byId("on-demand-failed")], { host: NEW });
  },
  "11-lien-attente": async (t) => {
    await noted(t);
    t.moving("hold");
    await t.go(OLD, "?code=essai");
    await t.shot("", [WAIT], { host: OLD });
  },
  "12-lien-serveur-muet": async (t) => {
    await noted(t);
    t.moving("cut");
    await t.go(OLD, "?code=essai");
    await t.shot("fenetre", [RETRY], { host: OLD, search: "?code=essai", ...NO_WAY_OUT });
    t.moving("hold");
    await t.leaving(() => touch(t.page, RETRY));
    await t.shot("reessayer", [WAIT], { host: OLD, search: "?code=essai" });
  },
  "13-14-lien-partie-restee": async (t) => {
    await noted(t);
    t.later(6 * MINUTE);
    await t.go(OLD, DEAD);
    await t.shot("lien", [LINK, GAME], { host: OLD, misses: [STAY] });
    await t.go(OLD);
    await t.shot("visite-suivante", [STAY, GAME], { host: OLD, misses: [LINK] });
  },
  "15-lien-partie-deja-arrivee": async (t) => {
    await t.go(OLD);
    await t.see([MOVED], { host: NEW });
    await t.go(OLD, "?code=essai");
    await t.shot("", [LINK, GAME], { host: NEW, misses: [MOVED] });
  },
  "15b-lien-et-arrivee-ensemble": async (t) => {
    await noted(t);
    await t.go(OLD, "?code=essai");
    await t.shot("lien-d-abord", [LINK, GAME], { host: NEW, misses: [MOVED] });
    await t.page.press(key("Escape", 27));
    await sleep(500);
    await t.shot("puis-l-arrivee", [MOVED, GAME], { host: NEW, misses: [LINK] });
  },
  "16-lien-sans-demenagement": async (t) => {
    await t.go(OLD, DEAD);
    await t.shot("", [LINK, GAME], { host: OLD });
  },
  "17-trop-de-comptes": async (t) => {
    t.world.fake.state.crowded = true;
    await t.go(OLD);
    await t.shot("attente", [CROWDED], { host: NEW, misses: [RETRY, GAME] });
    t.world.fake.state.crowded = false;
    await t.leaving(() => undefined, 20_000);
    await t.shot("arrivee", [MOVED, GAME], { host: NEW });
  },
  "18-langue-absente": async (t) => {
    await noted(t);
    t.taking("cut");
    t.world.files["texts-"] = "cut";
    await t.go(NEW);
    await t.shot("silence", [SILENT], { host: NEW, misses: [RETRY, GAME] });
    t.world.files["texts-"] = "open";
    await t.shot("fenetre", [RETRY], { host: NEW, ...NO_WAY_OUT });
  },
  "19-partie-d-ici-dans-l-application": {
    there: () => ({ [SESSION]: "", [PASSAGE]: JSON.stringify({ step: "gone" }) }),
    run: async (t) => {
      await t.go(NEW);
      await t.shot("temoin", [GONE], { host: NEW, misses: [GAME] });
      await t.go(OLD);
      await t.shot("arrivee", [MOVED, GAME], { host: NEW, misses: [GONE] });
      await t.go(NEW);
      await t.shot("visite-suivante", [GAME], { host: NEW, misses: [GONE, MOVED] });
    },
  },
  "20-partie-d-ici-en-partance": {
    there: (fake) => ({ [SESSION]: "", [PASSAGE]: JSON.stringify(given(fake)) }),
    run: async (t) => {
      await t.go(OLD);
      await t.shot("arrivee", [READY], { host: NEW, misses: [GONE, GAME] });
      t.world.given = "gone";
      await t.go(NEW);
      await t.shot("visite-suivante", [GAME], { host: NEW, misses: [READY, GONE] });
    },
  },
};

const look = (wanted, misses) => `(() => {
  const count = (selector) => document.querySelectorAll(selector).length;
  const buttons = [...document.querySelectorAll(".sheet button, .sheet a.button, .crash button, .on-demand-failed button")];
  const small = buttons.filter((one) => {
    const box = one.getBoundingClientRect();
    return box.width > 0 && box.height < 43.5;
  });
  return {
    absent: ${JSON.stringify(wanted)}.filter((one) => count(one) === 0),
    extra: ${JSON.stringify(misses)}.filter((one) => count(one) > 0),
    small: small.map((one) => one.dataset.testid ?? one.className),
    sideways: document.documentElement.scrollWidth > innerWidth,
    lang: document.documentElement.lang,
    host: location.hostname,
    search: location.search,
    hash: location.hash,
    program: [...document.scripts].map((one) => new URL(one.src, location.href).pathname),
  };
})()`;

const programIn = (html) => /<script[^>]* src="([^"]+)"/.exec(html)?.[1];

async function until(ask, ms) {
  const end = Date.now() + ms;
  let last = null;
  while (Date.now() < end) {
    last = await ask().catch(() => null);
    if (last?.isDone) return last;
    await sleep(100);
  }
  return last;
}

function guide(page, made, { size, name, lang, problems, program }) {
  const see = async (wanted, { host, misses = [] }, ms = 20_000) => {
    const ask = async () => {
      const seen = await page.evaluate(look(wanted, misses));
      return { ...seen, isDone: seen.absent.length === 0 && seen.host === host };
    };
    const seen = await until(ask, ms);
    if (seen?.isDone !== true) problems.push(`absent : ${wanted.join(", ")} sur ${host}`);
    return seen;
  };
  const check = (step, seen, { search }) => {
    const add = (text) => problems.push(`${step || name} : ${text}`);
    for (const one of seen.extra) add(`${one} est là`);
    for (const one of seen.small) add(`${one} trop petit`);
    if (seen.sideways) add("la page déborde");
    if (!seen.program.includes(program)) add("un autre jeu que celui à essayer");
    if (search !== undefined && seen.search !== search) add(`requête ${seen.search}`);
  };
  return {
    ...made,
    ...{ page, size, see, problems },
    go: async (host, tail = "") => {
      await page.goto("about:blank");
      let timer;
      const late = new Promise((_, stop) => {
        timer = setTimeout(() => stop(new Error(`${host}${tail} ne charge pas`)), 20_000);
      });
      await Promise.race([page.goto(`https://${host}/${tail}`), late]).finally(() => {
        clearTimeout(timer);
      });
    },
    leaving: async (act, ms = 15_000) => {
      await page.evaluate("void (window.__avant = true)");
      await act();
      const ask = async () => ({ isDone: await page.evaluate("window.__avant === undefined") });
      if ((await until(ask, ms))?.isDone !== true) problems.push("la page ne se recharge pas");
    },
    shot: async (step, wanted, rules) => {
      const seen = await see(wanted, rules);
      await sleep(600);
      const now = await page.evaluate(look(wanted, rules.misses ?? [])).catch(() => seen);
      if (now !== null) check(step, now, rules);
      const label = step === "" ? name : `${name}-${step}`;
      await shoot(page, OUT === null ? null : path.resolve(OUT), size, `${lang}-${label}`);
    },
  };
}

async function play(browser, parts, { name, lang, size }) {
  const scene = SCENES[name];
  const { run, there = () => ({}) } = typeof scene === "function" ? { run: scene } : scene;
  const made = createWorld(parts.fixture, parts.visit);
  const { fake, problems } = made.world;
  const common = { ...NO_TUTORIAL, "o27.langue": lang };
  const stored = {
    [OLD]: { ...common, [SESSION]: JSON.stringify(fake.player(true, 30)) },
    [NEW]: { ...common, ...there(fake) },
  };
  const mobile = size.width < 600;
  const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
  await plug(page, made.world, BASE, stored);
  try {
    await run(guide(page, made, { size, name, lang, problems, program: parts.program }));
  } catch (error) {
    problems.push(`arrêt : ${error.message}`);
  }
  made.world.isOver = true;
  if (fake.state.reused.length > 0) problems.push("un jeton déjà servi a été présenté");
  await page.close();
  return problems;
}

async function main() {
  const wanted = Object.keys(SCENES).filter((name) => new RegExp(ONLY).test(name));
  const states = await makeStates();
  const visit = states.build(9);
  const fixture = await states.load("/src/game/addressServer.fixture.ts");
  await states.close();
  const program = programIn(await (await fetch(BASE)).text());
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(
    PORT,
    async (browser) => {
      for (const name of wanted)
        for (const lang of LANGS)
          for (const size of SIZES) {
            const problems = await play(browser, { visit, fixture, program }, { name, lang, size });
            const place = `${lang}-${name} ${String(size.width)}`;
            if (problems.length > 0) console.log(`${place} : ${problems.join(" ; ")}`);
            wrong += problems.length;
          }
    },
    CUT_OFF,
  );
  console.log(`${String(wanted.length)} scènes, ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 && wanted.length > 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
