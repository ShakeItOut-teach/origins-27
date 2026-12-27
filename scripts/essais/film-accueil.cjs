const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { alone, key, shoot } = require("./gestes.cjs");
const { load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9391);

const SIZES = [
  [320, 455],
  [320, 568],
  [375, 667],
  [375, 812],
  [667, 375],
  [812, 375],
  [768, 1024],
  [1280, 800],
];
const LOW_SIZES = [
  [412, 400],
  [360, 410],
  [375, 553],
];
const EVERY_SIZE = [...SIZES, ...LOW_SIZES];
const MOMENTS = [
  ["etape-armee", 18],
  ["etape-heros", 24],
  ["titre-gratuit", 39.5],
  ["titre-nuits", 46.5],
  ["titre-collection", 50],
  ["titre-apex", 54],
  ["titre-autres", 61],
];

const seen = `(() => {
  const at = (selector) => {
    const element = document.querySelector(selector);
    if (element === null) return null;
    const box = element.getBoundingClientRect();
    return [box.left, box.top, box.right, box.bottom].map(Math.round);
  };
  const light = (element) => {
    if (element === null) return null;
    const { backgroundColor, opacity } = getComputedStyle(element);
    const parts = (backgroundColor.match(/[\\d.]+/g) ?? [0]).slice(0, 3).map(Number);
    return (Math.max(...parts) / 255) * Number(opacity);
  };
  const video = document.querySelector(".film video");
  return {
    still: document.querySelector(".film.is-still") !== null,
    go: at(".film-go"),
    goLight: light(document.querySelector(".film-go")),
    playLight: light(document.querySelector('[data-testid="arrival-play"]')),
    stake: at(".film-stake"),
    said: document.querySelector('.film [role="status"]:not(.invited-by)')?.textContent ?? "",
    shownStake: document.querySelector(".film-stake")?.textContent ?? "",
    shownStep: document.querySelector(".film-step.is-lit .film-step-text")?.textContent ?? "",
    sound: at(".film-sound"),
    play: at('[data-testid="arrival-play"]'),
    banner: at(".invited-by p"),
    step: at(".film-step.is-lit .film-step-text"),
    title: at(".film-title.is-lit"),
    lines: [...document.querySelectorAll(".film-title.is-lit span")].map((line) => {
      const range = document.createRange();
      range.selectNodeContents(line);
      return Math.round(range.getBoundingClientRect().width);
    }),
    room: document.querySelector(".film-screen")?.clientWidth ?? 0,
    list: at(".film-pitch .film-steps"),
    goal: at(".film-pitch .film-goal"),
    screen: at(".film-screen"),
    picture: at(".is-still .film-picture"),
    file: document.querySelector(".is-still .film-picture")?.currentSrc ?? "",
    scrolls: (() => {
      const box = document.querySelector(".arrival");
      return box !== null && box.scrollHeight > box.clientHeight;
    })(),
    video: video && {
      at: video.currentTime,
      paused: video.paused,
      muted: video.muted,
      src: video.getAttribute("src"),
    },
    focus: document.activeElement?.dataset.testid ?? null,
    ringed: (() => {
      const { activeElement } = document;
      if (activeElement === null) return null;
      const { outlineStyle } = getComputedStyle(activeElement);
      return outlineStyle === "none" ? null : (activeElement.dataset.testid ?? "ailleurs");
    })(),
  };
})()`;

const meets = (a, b) =>
  a !== null && b !== null && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

const isLow = ({ width, height }) => width < 540 && height <= 540;

function layoutProblems(shown, width, height) {
  const problems = [];
  const { go } = shown;
  if (go === null || go[1] < 0 || go[3] > height || go[0] < 0 || go[2] > width)
    problems.push("le bouton n'est pas tout entier à l'écran");
  if (go !== null && go[3] - go[1] < 44) problems.push("le bouton fait moins de 44 px");
  if (shown.play !== null) {
    const [left, top, right, bottom] = shown.play;
    const expected = isLow({ width, height }) ? 80 : 96;
    if (right - left !== expected || bottom - top !== expected)
      problems.push(`le bouton « lecture » ne fait pas ${expected} px`);
  }
  if (shown.scrolls) problems.push("la page défile");
  const boxes = ["banner", "go", "stake", "sound", "play", "step", "title", "list", "goal"];
  for (const [index, one] of boxes.entries())
    for (const other of boxes.slice(index + 1))
      if (meets(shown[one], shown[other])) problems.push(`${one} touche ${other}`);
  for (const wide of shown.lines)
    if (wide > shown.room) problems.push(`un titre de ${wide} px pour ${shown.room} px`);
  return problems;
}

const STEP_CONTRAST = 4.5;

async function stepsProblems(page) {
  const steps = (visibility) =>
    page.evaluate(`document.querySelector(".film-steps").style.visibility = "${visibility}"; true`);
  await steps("hidden");
  const behind = (await page.shot(95)).toString("base64");
  await steps("");
  const contrast = await page.evaluate(`(async () => {
    const bytes = Uint8Array.from(atob("${behind}"), (letter) => letter.charCodeAt(0));
    const shot = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
    const box = document.querySelector(".film-steps").getBoundingClientRect();
    const scale = shot.width / innerWidth;
    const [left, top, width, height] = [box.x, box.y, box.width, box.height].map(
      (side) => Math.round(side * scale),
    );
    const canvas = new OffscreenCanvas(width, height).getContext("2d");
    canvas.drawImage(shot, left, top, width, height, 0, 0, width, height);
    const { data } = canvas.getImageData(0, 0, width, height);
    const light = (parts) => {
      const [red, green, blue] = parts.map((part) => {
        const share = part / 255;
        return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    let brightest = 0;
    for (let at = 0; at < data.length; at += 4)
      brightest = Math.max(brightest, light([data[at], data[at + 1], data[at + 2]]));
    const texts = [".film-rank", ".film-steps li"].map((selector) =>
      light(getComputedStyle(document.querySelector(selector)).color.match(/\\d+/g).map(Number)),
    );
    return (Math.min(...texts) + 0.05) / (brightest + 0.05);
  })()`);
  return contrast < STEP_CONTRAST ? [`étapes au contraste de ${contrast.toFixed(1)}`] : [];
}

const isWhite = (light) => light !== null && light > 0.9;
const isDark = (light) => light !== null && light < 0.2;

function whiteProblems(shown, { go, play = false }) {
  const problems = [];
  if (!(go ? isWhite : isDark)(shown.goLight))
    problems.push(`« C'est parti » n'est pas ${go ? "blanc" : "sombre"} (${shown.goLight})`);
  if (play !== (shown.playLight === null ? false : isWhite(shown.playLight)))
    problems.push(`le bouton « lecture » ${play ? "n'est pas" : "est"} blanc`);
  return problems;
}

async function until(page, test, limit) {
  const start = Date.now();
  while (Date.now() - start < limit) {
    const shown = await page.evaluate(seen);
    if (test(shown)) return shown;
    await sleep(100);
  }
  return null;
}

const playing = (shown) => shown.video !== null && shown.video.at > 0;

const isTouched = ({ width, height }) => Math.min(width, height) < 600;

function ringProblem(shown, size) {
  const expected = isTouched(size) ? null : shown.focus;
  return shown.ringed === expected ? [] : [`avant tout geste, contour : ${shown.ringed}`];
}

async function arrive(
  browser,
  { width, height, lang = "fr", still = false, before = "", network, base = BASE },
) {
  const small = isTouched({ width, height });
  const page = await browser.page({ width, height, scale: small ? 2 : 1, mobile: small });
  if (small)
    await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (still)
    await page.call("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
  await page.call("Network.enable");
  if (network !== undefined) await network(page);
  await page.before(
    `performance.setResourceTimingBufferSize(5000); localStorage.clear(); localStorage.setItem("o27.langue", "${lang}"); ${before}`,
  );
  await load(page, `${base}/?vitesse=60`);
  if ((await until(page, (shown) => shown.go !== null, 8000)) === null)
    throw new Error("l'arrivée ne paraît pas");
  return page;
}

const seek = (at) => `new Promise((done) => {
  const video = document.querySelector(".film video");
  video.addEventListener("seeked", () => done(true), { once: true });
  video.currentTime = ${String(at)};
})`;

const blockFilm = (page) => page.call("Network.setBlockedURLs", { urls: ["*/film/*.mp4"] });

const holdFilm = (page) =>
  page.call("Fetch.enable", { patterns: [{ urlPattern: "*/film/*.mp4" }] });

async function looks(browser, report) {
  for (const lang of ["fr", "en"])
    for (const [width, height] of EVERY_SIZE) {
      const name = `${width}x${height}-${lang}`;
      const page = await arrive(browser, { width, height, lang });
      if ((await until(page, playing, 8000)) === null) report(name, ["le film ne part pas"]);
      else
        for (const [moment, at] of MOMENTS) {
          await page.evaluate(seek(at));
          await sleep(500);
          const shown = await page.evaluate(seen);
          const problems = [
            ...layoutProblems(shown, width, height),
            ...whiteProblems(shown, { go: at >= 59.7 }),
          ];
          problems.push(...ringProblem(shown, { width, height }));
          if (shown.step === null && shown.title === null) problems.push("aucun texte");
          report(`${name} ${moment}`, problems);
          await shoot(page, OUT, { width, height }, `${moment}-${lang}`);
        }
      await page.evaluate(seek(18));
      await sleep(500);
      const again = await page.evaluate(seen);
      report(`${name} film vu, qui recommence`, [
        ...layoutProblems(again, width, height),
        ...whiteProblems(again, { go: true }),
      ]);
      await shoot(page, OUT, { width, height }, `film-vu-${lang}`);
      await page.close();

      const wait = await arrive(browser, { width, height, lang, network: holdFilm });
      await sleep(600);
      const waited = await wait.evaluate(seen);
      report(`${name} film qui charge`, [
        ...layoutProblems(waited, width, height),
        ...whiteProblems(waited, { go: false }),
      ]);
      await shoot(wait, OUT, { width, height }, `film-qui-charge-${lang}`);
      await wait.close();

      const fixed = await arrive(browser, { width, height, lang, still: true });
      await sleep(600);
      const shown = await fixed.evaluate(seen);
      const problems = layoutProblems(shown, width, height);
      if (!shown.still || shown.list === null) problems.push("pas de page sans film");
      problems.push(...ringProblem(shown, { width, height }));
      problems.push(...(await stepsProblems(fixed)));
      problems.push(...whiteProblems(shown, { go: true }));
      report(`${name} sans film`, problems);
      await shoot(fixed, OUT, { width, height }, `sans-film-${lang}`);
      await fixed.close();
    }
}

const PHONE = { width: 375, height: 812 };

async function leaves(page) {
  await page.tap('[data-testid="arrival-descend"]');
  await sleep(300);
  return page.evaluate(`document.querySelector(".film, .arrival-scene.is-film") === null`);
}

const TAB = key("Tab", 9);
const ARROW = key("ArrowDown", 40);

async function falls(browser, report, name, options, { limit, asked, onSound = false }) {
  const page = await arrive(browser, {
    ...PHONE,
    ...options,
    before: `${options.before ?? ""};
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (entry.name.endsWith(".mp4")) window.filmAsked = true;
          else if (entry.name.includes("/film/image-fixe-")) window.stillAsked = true;
      }).observe({ type: "resource", buffered: true });`,
  });
  if (onSound) await page.press(TAB);
  const start = Date.now();
  const shown = await until(page, (now) => now.still, limit);
  const problems = [];
  if (shown === null) problems.push("la page sans film ne paraît pas");
  else {
    if (shown.go === null || shown.list === null) problems.push("il manque le bouton ou la liste");
    if (shown.play !== null) problems.push("un bouton « lecture » paraît");
    if (shown.focus !== "arrival-descend") problems.push("le focus est perdu");
    const wasAsked = (await page.evaluate("window.filmAsked === true")) === true;
    if (asked === false && wasAsked) problems.push("le film a été demandé");
    const stillAsked = (await page.evaluate("window.stillAsked === true")) === true;
    if (stillAsked !== (options.still === true))
      problems.push(`image fixe demandée : ${stillAsked}`);
    if (!shown.file.includes(options.still === true ? "/image-fixe-" : "/attente-"))
      problems.push(`image montrée : ${shown.file}`);
    if (!(await leaves(page))) problems.push("le bouton ne mène pas à la suite");
  }
  report(`${name} (${((Date.now() - start) / 1000).toFixed(1)} s)`, problems);
  await page.close();
}

const saver = (value) =>
  `Object.defineProperty(navigator, "connection", { value: ${JSON.stringify(value)} })`;
const savingPower = `window.plays = [];
  window.touchIsEnough = true;
  const start = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this.tagName !== "VIDEO") return start.call(this);
    const touch = window.event?.isTrusted === true && window.event.type === "click";
    window.plays.push(touch);
    window.film = this;
    return touch && window.touchIsEnough
      ? start.call(this)
      : Promise.reject(new DOMException("non", "NotAllowedError"));
  }`;

async function failures(browser, report) {
  const quick = { limit: 1500, asked: false };
  await falls(browser, report, "moins d'animations", { still: true }, quick);
  await falls(browser, report, "données économisées", { before: saver({ saveData: true }) }, quick);
  await falls(browser, report, "réseau 3g", { before: saver({ effectiveType: "3g" }) }, quick);
  await falls(browser, report, "film absent", { network: blockFilm }, { limit: 4000 });
  await falls(
    browser,
    report,
    "film qui n'arrive jamais",
    { network: holdFilm },
    { limit: 11_000, onSound: true },
  );
}

const PLAY = '[data-testid="arrival-play"]';
const ENTER = { ...key("Enter", 13), text: "\r" };

async function askingPage(browser, { before = "", ...size }) {
  const page = await arrive(browser, { ...size, before: `${savingPower}; ${before}` });
  const shown = await until(page, (now) => now.play !== null, 4000);
  await sleep(400);
  return { page, shown };
}

async function asksEverywhere(browser, report) {
  const sizes = [...EVERY_SIZE, [390, 844]].flatMap(([width, height]) =>
    ["fr", "en"].map((lang) => ({ width, height, lang })),
  );
  for (const size of sizes) {
    const { page } = await askingPage(browser, size);
    const shown = await page.evaluate(seen);
    const problems = layoutProblems(shown, size.width, size.height);
    if (shown.play === null) problems.push("pas de bouton « lecture »");
    else {
      const middle = (shown.play[0] + shown.play[2]) / 2;
      const wide = (shown.screen[0] + shown.screen[2]) / 2;
      if (isLow(size)) {
        if (shown.play[0] < shown.list[2] || shown.play[3] > shown.list[3])
          problems.push("le bouton n'est pas à côté des étapes");
      } else if (Math.abs(middle - wide) > 1)
        problems.push("le bouton n'est pas au milieu de l'image");
    }
    if (!shown.still || shown.list === null || shown.goal === null)
      problems.push("la page sans film n'est pas entière");
    if (shown.focus !== "arrival-play") problems.push("le bouton « lecture » n'a pas le focus");
    problems.push(...(await stepsProblems(page)));
    problems.push(...ringProblem(shown, size));
    problems.push(...whiteProblems(shown, { go: false, play: true }));
    await shoot(page, OUT, size, `lecture-${size.lang}`);
    await page.tap(PLAY);
    const after = await until(page, playing, 8000);
    if (after === null) problems.push("le toucher ne lance pas le film");
    else {
      if (after.play !== null || after.still) problems.push("la page reste sans film");
      await sleep(300);
      if ((await page.evaluate(seen)).said !== "")
        problems.push("le film avance, l'attente reste écrite");
      problems.push(...layoutProblems(after, size.width, size.height));
      problems.push(...whiteProblems(after, { go: false }));
      if (after.focus !== "arrival-descend") problems.push("touché, le focus est perdu");
      if (after.ringed !== null) problems.push("touché du doigt, un contour de clavier paraît");
      await page.evaluate(seek(18));
      await sleep(500);
      await shoot(page, OUT, size, `lecture-touchee-${size.lang}`);
    }
    report(`${size.width}x${size.height}-${size.lang} économie d'énergie, un toucher`, problems);
    await page.close();
  }
}

async function asksAgain(browser, report) {
  const { page, shown: first } = await askingPage(browser, PHONE);
  const problems = [];
  const check = (ok, text) => {
    if (!ok) problems.push(text);
  };
  const plays = () => page.evaluate("window.plays.length");
  check(first !== null, "pas de bouton « lecture »");
  await sleep(10_000);
  check((await page.evaluate(seen)).play !== null, "le bouton s'en va tout seul");
  check((await plays()) === 1, "le film est redemandé sans toucher");
  await page.evaluate("window.touchIsEnough = false");
  await page.tap(PLAY);
  await sleep(2500);
  const refused = await page.evaluate(seen);
  check(refused.play !== null && refused.still, "toucher refusé : le bouton ne revient pas");
  check((await plays()) === 2, "toucher refusé : le film est redemandé sans fin");
  await page.evaluate("window.touchIsEnough = true");
  check(refused.focus === "arrival-play", "le focus ne revient pas au bouton");
  check(refused.ringed === null, "touché du doigt, un contour paraît");
  await page.press(ARROW);
  const keyed = await page.evaluate(seen);
  check(
    keyed.focus === "arrival-play" && keyed.ringed === "arrival-play",
    "la première touche ne montre pas le contour de « lecture »",
  );
  await page.press(TAB);
  check((await page.evaluate(seen)).focus === "arrival-descend", "Tab ne mène pas à la suite");
  await page.press({ ...TAB, modifiers: 8 });
  check((await page.evaluate(seen)).focus === "arrival-play", "le clavier ne mène pas au bouton");
  await shoot(page, OUT, PHONE, "lecture-clavier-fr");
  await page.press(ENTER);
  const started = await until(page, playing, 8000);
  check(started !== null && started.play === null, "au clavier, le film ne part pas");
  check(started?.ringed === "arrival-descend", "le film parti, le focus est perdu");
  check(started?.video?.muted === true, "le film part avec du son");

  await page.tap(".film-sound");
  await sleep(300);
  check((await page.evaluate(seen)).video?.muted === false, "le son ne se met pas");
  await page.evaluate("window.film.pause()");
  const paused = await until(page, (now) => now.play !== null, 3000);
  check(paused?.video?.muted === true, "pause du téléphone, son mis : le bouton ne revient pas");
  await page.tap(PLAY);
  check((await until(page, (now) => now.play === null, 2000)) !== null, "le film ne repart pas");
  await page.evaluate(hide(true));
  await page.evaluate(hide(false));
  check(
    (await until(page, (now) => now.play !== null, 2000)) !== null,
    "page retrouvée : le bouton ne revient pas",
  );
  problems.push(...whiteProblems(await page.evaluate(seen), { go: false, play: true }));
  await page.tap(PLAY);
  await until(page, playing, 2000);
  await page.evaluate(seek(60));
  await sleep(500);
  await page.evaluate(seek(18));
  await page.evaluate(hide(true));
  await page.evaluate(hide(false));
  const seenAgain = await until(page, (now) => now.play !== null, 2000);
  check(seenAgain !== null, "film vu, page retrouvée : le bouton ne revient pas");
  if (seenAgain !== null) problems.push(...whiteProblems(seenAgain, { go: true }));
  check(seenAgain?.focus === "arrival-descend", "film vu : « C'est parti » perd le focus");
  await sleep(400);
  await shoot(page, OUT, PHONE, "lecture-film-vu-fr");
  check(await leaves(page), "« C'est parti » ne mène pas à la suite");
  check(
    (await page.evaluate(`window.film.getAttribute("src")`)) === null,
    "la vidéo n'est pas rendue",
  );
  report("économie d'énergie : attente, refus, clavier, pause, page retrouvée, départ", problems);
  await page.close();
}

const NEWS = {
  fr: ["Le film arrive…", "Le film n’est pas venu. Vous pouvez réessayer, ou continuer."],
  en: ["The film is coming…", "The film didn’t come. You can try again, or carry on."],
};

async function asksInVain(browser, report) {
  const sizes = [PHONE, { width: 1280, height: 800 }, { width: 320, height: 455 }].concat(
    LOW_SIZES.map(([width, height]) => ({ width, height })),
  );
  for (const size of sizes.flatMap((one) => ["fr", "en"].map((lang) => ({ ...one, lang })))) {
    const { page, shown } = await askingPage(browser, { ...size, network: holdFilm });
    const [coming, missed] = NEWS[size.lang];
    const problems = [];
    if (shown?.said !== "") problems.push("avant le toucher, une nouvelle est dite");
    await page.tap(PLAY);
    await sleep(600);
    const waits = await page.evaluate(seen);
    if (waits.play !== null || waits.still) problems.push("touché, le film n'est pas attendu");
    if (waits.said !== coming || waits.shownStep !== coming)
      problems.push("rien ne dit que le film arrive");
    problems.push(...layoutProblems(waits, size.width, size.height));
    await shoot(page, OUT, size, `lecture-attente-${size.lang}`);
    const failed = await until(page, (now) => now.play !== null, 11_000);
    if (failed === null) problems.push("le film ne vient pas : le bouton ne revient pas");
    else {
      problems.push(...layoutProblems(failed, size.width, size.height));
      if (failed.said !== missed || failed.shownStake !== missed)
        problems.push("rien ne dit que le film n'est pas venu");
      if (String(failed.list) !== String(shown?.list))
        problems.push("à l'échec, les étapes ont bougé");
    }
    await sleep(400);
    await shoot(page, OUT, size, `lecture-echec-${size.lang}`);
    await page.tap(PLAY);
    await sleep(300);
    if ((await page.evaluate(seen)).said !== coming)
      problems.push("touché de nouveau, l'échec reste écrit");
    report(
      `${size.width}x${size.height}-${size.lang} économie d'énergie, le film touché ne vient pas`,
      problems,
    );
    await page.close();
  }
}

const INVITED = [
  ["useState(store.getInvited)", 'useState({ code: "K7PM2Q", arrival: "guest" })'],
  ["community !== null", "true"],
  ["community.friends", "window.askHost"],
];
const HOST = { name: "Thoracopleura abyssalis", portrait: null, hue: 210 };
const hostLater = `const ready = new Promise((answers) => { window.hostAnswers = answers; });
  window.askHost = () => ready.then(() => Response.json(${JSON.stringify({ host: HOST })}));`;

function invite(request, response) {
  if (new URL(request.url, BASE).pathname !== "/src/ui/Arrival.tsx") return false;
  void fetch(new URL(request.url, BASE))
    .then((answer) => answer.text())
    .then((code) => {
      let invited = code;
      for (const [from, to] of INVITED) {
        if (!invited.includes(from)) throw new Error(`Arrival.tsx ne dit plus : ${from}`);
        invited = invited.replaceAll(from, to);
      }
      response.writeHead(200, { "content-type": "text/javascript" });
      response.end(invited);
    });
  return true;
}

async function asksInvited(browser, report) {
  const server = await between(invite);
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const [width, height] of EVERY_SIZE)
    for (const lang of ["fr", "en"]) {
      const size = { width, height };
      const { page, shown } = await askingPage(browser, { ...size, lang, base, before: hostLater });
      const problems = [];
      await page.evaluate("window.hostAnswers()");
      const met = await until(page, (now) => now.banner !== null, 4000);
      await sleep(400);
      if (met === null) problems.push("le bandeau ne paraît pas");
      else {
        if (String(met.play) !== String(shown?.play)) problems.push("le bouton a bougé");
        problems.push(...layoutProblems(met, width, height));
        problems.push(...(await stepsProblems(page)));
        problems.push(...whiteProblems(met, { go: false, play: true }));
      }
      await shoot(page, OUT, size, `lecture-invite-${lang}`);
      await page.tap(PLAY);
      const after = await until(page, playing, 8000);
      if (after === null) problems.push("le toucher ne lance pas le film");
      else {
        problems.push(...layoutProblems(after, width, height));
        if (String(after.banner) !== String(met?.banner)) problems.push("le bandeau a bougé");
        if (meets(shown?.play ?? null, after.sound))
          problems.push("le bouton « lecture » était à la place de celui du son");
      }
      report(`${width}x${height}-${lang} invité, économie d'énergie`, problems);
      await page.close();
    }
  server.closeAllConnections();
  server.close();
}

const FILM_KEPT = 2_000_000;

function cutFilm(request, response) {
  if (!request.url.includes(".mp4")) return false;
  const bytes = fs.readFileSync(
    path.join(__dirname, "../../packages/client/public", new URL(request.url, BASE).pathname),
  );
  const from = Number(/bytes=(\d+)/.exec(request.headers.range ?? "")?.[1] ?? 0);
  if (from >= FILM_KEPT) {
    response.destroy();
    return true;
  }
  response.writeHead(206, {
    "accept-ranges": "bytes",
    "content-type": "video/mp4",
    "content-length": bytes.length - from,
    "content-range": `bytes ${from}-${bytes.length - 1}/${bytes.length}`,
  });
  response.write(bytes.subarray(from, FILM_KEPT));
  setTimeout(() => response.destroy(), 1000);
  return true;
}

function between(answers) {
  const server = http.createServer((request, response) => {
    if (answers(request, response)) return;
    const passed = http.request(
      new URL(request.url, BASE),
      { method: request.method, headers: { ...request.headers, host: new URL(BASE).host } },
      (answer) => {
        response.writeHead(answer.statusCode, answer.headers);
        answer.pipe(response);
      },
    );
    passed.on("error", () => response.destroy());
    request.pipe(passed);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function cutMidway(browser, report) {
  const server = await between(cutFilm);
  const page = await arrive(browser, {
    ...PHONE,
    base: `http://127.0.0.1:${server.address().port}`,
  });
  let last = 0;
  const shown = await until(
    page,
    (now) => {
      last = Math.max(last, now.video?.at ?? 0);
      return now.still;
    },
    60_000,
  );
  const problems = [];
  if (last < 5) problems.push("le film ne part pas");
  if (shown === null) problems.push("la page sans film ne paraît pas");
  report(`réseau coupé en route, film lu jusqu'à ${last.toFixed(1)} s`, problems);
  if (shown !== null) await shoot(page, OUT, PHONE, "coupe-en-route-fr");
  await page.close();
  server.closeAllConnections();
  server.close();
}

const TURTLE = [248 / 1170, 580 / 1170];

async function lostPicture(browser, report) {
  for (const [width, height] of SIZES.filter(([wide, tall]) => tall > 500 && tall > wide)) {
    const page = await arrive(browser, {
      width,
      height,
      still: true,
      network: (one) => one.call("Network.setBlockedURLs", { urls: ["*/film/image-fixe-*"] }),
    });
    await until(page, (now) => now.file.includes("/attente-"), 4000);
    await sleep(400);
    const { screen, picture, file, list } = await page.evaluate(seen);
    const [top, bottom] = TURTLE.map((part) => picture[1] + (picture[3] - picture[1]) * part);
    const problems = [];
    if (!file.includes("/attente-")) problems.push("l'image d'attente ne paraît pas");
    if (top < 0) problems.push(`la tortue est coupée de ${Math.round(-top)} px`);
    if (width < 768 && bottom > list[1]) problems.push("la tortue touche les étapes");
    if (width >= 768 && picture[1] !== screen[1])
      problems.push("l'image est décalée sur deux colonnes");
    report(`${width}x${height} image fixe absente`, problems);
    await shoot(page, OUT, { width, height }, "image-fixe-absente-fr");
    await page.close();
  }
}

const hide = (hidden) => `(() => {
  Object.defineProperty(document, "hidden", { value: ${String(hidden)}, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
})()`;

const asked = (part) => `performance.getEntriesByType("resource").some((entry) =>
  entry.name.includes("${part}"))`;

async function living(browser, report, size) {
  const page = await arrive(browser, {
    ...size,
    before: `const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.film = this; return play.call(this); };`,
  });
  const problems = [];
  const check = (ok, text) => {
    if (!ok) problems.push(text);
  };
  const first = await until(page, playing, 8000);
  check(first?.video.muted === true, "le film ne part pas muet");
  check(first?.play === null, "un bouton « lecture » paraît sans raison");
  check(first?.focus === "arrival-descend", "le focus n'est pas sur le bouton");
  if (first !== null) problems.push(...ringProblem(first, size));
  await page.press(ARROW);
  const keyed = await page.evaluate(seen);
  check(
    keyed.focus === "arrival-descend" && keyed.ringed === "arrival-descend",
    "la première touche ne montre pas le contour de « C'est parti »",
  );
  await shoot(page, OUT, size, "clavier-c-est-parti-fr");

  await page.press(TAB);
  check((await page.evaluate(seen)).ringed === "arrival-sound", "Tab ne mène pas au son");
  await shoot(page, OUT, size, "clavier-sur-le-son-fr");
  await page.press({ key: " ", code: "Space", text: " ", windowsVirtualKeyCode: 32 });
  await sleep(300);
  const heard = await page.evaluate(seen);
  check(heard.video?.muted === false, "la barre d'espace ne met pas le son");
  await shoot(page, OUT, size, "son-mis-fr");

  await page.evaluate(hide(true));
  await sleep(200);
  const away = (await page.evaluate(seen)).video;
  check(away?.paused === true, "onglet caché, le film continue");
  await page.evaluate(hide(false));
  await sleep(600);
  const back = (await page.evaluate(seen)).video;
  check(back?.paused === false && back.at > away.at, "au retour, le film ne reprend pas");

  await page.evaluate(seek(62.2));
  await sleep(2500);
  const again = await page.evaluate(seen);
  check(again.video !== null && again.video.at < 5, "le film ne recommence pas");
  check(await page.evaluate(asked("/film/arrivee-")), "la mesure des demandes ne voit pas le film");
  check(!(await page.evaluate(asked("/musique/"))), "la musique du jeu part pendant le film");
  check(await leaves(page), "le bouton ne mène pas à la suite");
  await sleep(1500);
  check(await page.evaluate(asked("/musique/")), "la musique du jeu ne revient pas après le film");
  const gone = await page.evaluate(
    `({ src: window.film.getAttribute("src"), paused: window.film.paused })`,
  );
  check(gone.src === null && gone.paused, "la vidéo n'est pas rendue");
  report(
    `${size.width}x${size.height} vie du film : muet, clavier, son, onglet caché, boucle, départ`,
    problems,
  );
  await page.close();
}

alone(PORT, async (browser) => {
  let failed = 0;
  const report = (name, problems) => {
    if (problems.length > 0) failed += 1;
    console.log(`${problems.length === 0 ? "✓" : "✗"} ${name} ${problems.join(" ; ")}`);
  };
  await living(browser, report, PHONE);
  await living(browser, report, { width: 1280, height: 800 });
  await asksAgain(browser, report);
  await asksEverywhere(browser, report);
  await asksInvited(browser, report);
  await asksInVain(browser, report);
  await failures(browser, report);
  await cutMidway(browser, report);
  await lostPicture(browser, report);
  if (process.argv[5] !== "sans-tailles") await looks(browser, report);
  process.exitCode = failed === 0 ? 0 : 1;
});
