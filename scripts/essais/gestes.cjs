const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { openTrial } = require("./partie.cjs");

const TIER = 12;

const SIZES = [
  { width: 320, height: 568, keyboard: 253 },
  { width: 375, height: 667, keyboard: 260 },
  { width: 412, height: 900, keyboard: 330 },
  { width: 1280, height: 800, keyboard: 0 },
];

const FROZEN = `
  localStorage.setItem("o27.essai.horloge", JSON.stringify({
    real: Date.now() + 600_000, game: Date.now(), speed: 60,
  }));`;

const SLOW = `const real = Date.now.bind(Date);
  const start = real();
  Date.now = () => start + Math.floor((real() - start) / 60);`;

const ARMY = `${SLOW}
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = null;
  state.zone = 0;
  state.energy = 20;
  state.troops = { ...state.troops, hunter: 60, armored: 60, swift: 60 };
  state.organelles = { ...state.organelles, nursery: 6, symbiosome: 1 };
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);
  state.heroes.owned = { "heros-limule": { level: 3, stars: 1, experience: 0 } };
  state.heroes.offense = "heros-limule";`;

const LOCAL = {
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.carte.v1": JSON.stringify({ zone: 0, world: true }),
};

const byId = (id) => `[data-testid="${id}"]`;
const textOf = (id) => `document.querySelector('${byId(id)}')?.textContent ?? null`;
const count = (selector) => `document.querySelectorAll('${selector}').length`;

const shooter = (page, out, width) => async (name) => {
  if (out === null) return;
  fs.writeFileSync(path.join(out, `${name}-${String(width)}.jpg`), await page.shot(88));
};

async function touch(page, selector, index = 0) {
  const found = await page.evaluate(`(() => {
    const element = document.querySelectorAll('${selector}')[${String(index)}];
    element?.scrollIntoView({ block: "center", inline: "center" });
    element?.click();
    return element !== undefined;
  })()`);
  await sleep(700);
  return found;
}

async function back(page) {
  const arrow = { ...key("ArrowLeft", 37), nativeVirtualKeyCode: 37 };
  for (const type of ["rawKeyDown", "keyUp"])
    await page.call("Input.dispatchKeyEvent", {
      ...{ type, ...arrow, isSystemKey: true, modifiers: 1 },
    });
  await sleep(700);
}

const NOTE = `(() => {
  const note = document.querySelector('[data-testid="back-note"]');
  if (note === null) return null;
  const at = note.getBoundingClientRect();
  const crosses = (box) => box.width > 0 && box.height > 0 &&
    box.left < at.right - 0.5 && box.right > at.left + 0.5 && box.top < at.bottom - 0.5 && box.bottom > at.top + 0.5;
  const room = note.parentElement.closest('[aria-modal="true"], .passage-page') ?? document;
  const isSeen = (one) => note !== one && !note.contains(one) && one.closest(".sr-only, [hidden]") === null &&
    getComputedStyle(one).clipPath === "none" &&
    one.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const isRound = (one) => one.offsetWidth === one.offsetHeight &&
    parseFloat(getComputedStyle(one).borderTopLeftRadius) * 2 >= one.offsetWidth;
  const meets = (one) => {
    const box = one.getBoundingClientRect();
    if (!isRound(one)) return crosses(box);
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const far = [x - Math.min(Math.max(x, at.left), at.right), y - Math.min(Math.max(y, at.top), at.bottom)];
    return Math.hypot(...far) < box.width / 2;
  };
  const covers = [...room.querySelectorAll("button, a, input")].filter((one) => isSeen(one) && meets(one))
    .map((one) => one.dataset.testid ?? one.className);
  const words = document.createTreeWalker(room === document ? document.body : room, NodeFilter.SHOW_TEXT);
  for (let text = words.nextNode(); text !== null; text = words.nextNode()) {
    if (text.data.trim() === "" || !isSeen(text.parentElement)) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    if ([...range.getClientRects()].some(crosses)) covers.push("« " + text.data.trim().slice(0, 40) + " »");
  }
  const { lineHeight, height } = getComputedStyle(note);
  return {
    text: note.textContent,
    inside: at.left >= 0 && at.right <= innerWidth && at.top >= 0 && at.bottom <= innerHeight && height === lineHeight,
    room: room === document ? "page" : (room.dataset.testid ?? room.className),
    place: [at.left, at.top, at.right, at.bottom].map(Math.round),
    covers,
  };
})()`;

const noteWrong = (note) => {
  if (note === null) return ["la phrase ne vient pas"];
  return [
    ...(note.inside ? [] : ["la phrase déborde ou va à la ligne"]),
    ...note.covers.map((one) => `la phrase couvre ${one}`),
  ];
};

async function reveal(page, id) {
  await page.evaluate(`document.querySelector('${byId(id)}')
    ?.scrollIntoView({ block: "center" })`);
  await sleep(300);
}

const key = (name, code) => ({ key: name, code: name, windowsVirtualKeyCode: code });

async function keyboard(page, height) {
  await page.evaluate(`(() => {
    const view = window.visualViewport;
    Object.defineProperty(view, "height", {
      configurable: true, get: () => innerHeight - ${String(height)},
    });
    view.dispatchEvent(new Event("resize"));
    document.querySelector("#essai-clavier")?.remove();
    if (${String(height)} === 0) return;
    const keys = document.createElement("div");
    keys.id = "essai-clavier";
    keys.style.cssText = "position:fixed;inset:auto 0 0;height:${String(height)}px;background:#2b2d31";
    (document.querySelector("[role=dialog]") ?? document.body).append(keys);
  })()`);
  await sleep(300);
}

async function drag(page, { range, thumb }, share) {
  await page.evaluate(`${range}.scrollIntoView({ block: "center" })`);
  const [x, y, width, from] = await page.evaluate(`(() => {
    const range = ${range};
    const box = range.getBoundingClientRect();
    return [box.x, box.y + box.height / 2, box.width, Number(range.value) / Number(range.max)];
  })()`);
  const at = (part) => ({
    ...{ x: x + thumb / 2 + (width - thumb) * part, y },
    ...{ button: "left", clickCount: 1 },
  });
  await page.call("Input.dispatchMouseEvent", { type: "mousePressed", ...at(from) });
  for (let step = 1; step <= 8; step++)
    await page.call("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      ...at(from + ((share - from) * step) / 8),
      buttons: 1,
    });
  await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", ...at(share) });
  await sleep(200);
}

async function shoot(page, out, size, name) {
  if (out === null) return;
  await page.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
  await sleep(200);
  const file = `${name}-${String(size.width)}x${String(size.height)}.jpg`;
  fs.writeFileSync(path.join(out, file), await page.shot(90));
}

async function alone(port, run, flags = []) {
  const browser = await open(port, flags);
  try {
    return await run(browser);
  } finally {
    await browser.close();
  }
}

const closeSheet = (page) => touch(page, byId("glyph-close"));

async function openBuilding(page, id) {
  await page.tap(byId("tab-cell"));
  await sleep(900);
  await page.evaluate(`document.querySelector('${byId(`slot-${id}`)}').click()`);
  await sleep(1600);
  await page.evaluate("scrollTo(0, 0)");
  await sleep(150);
}

const TRIPS = `(document.querySelector('[data-testid="map-swim"]') === null ? 0
  : new Set([...document.querySelectorAll(".map-spot.is-aimed, .map-trip-time")].map((e) => e.dataset.id)).size)`;

const layout = `(() => {
  const box = (element) => element.getBoundingClientRect();
  const small = [...document.querySelectorAll(".sheet button, .map-tools button, .map-dock button, .map-zoom button")]
    .filter((button) => box(button).height < 43.5 || box(button).width < 43.5)
    .map((button) => button.dataset.testid ?? button.className);
  return {
    small,
    sideways: document.documentElement.scrollWidth > innerWidth,
    trips: ${TRIPS},
  };
})()`;

const openArmy = (page, base, more = "") =>
  openTrial(page, { base, tier: TIER, change: `${ARMY}${more}`, local: LOCAL });

async function openMap(page) {
  await touch(page, byId("tab-map"));
  await sleep(1800);
  await touch(page, byId("cut-you"));
  await sleep(900);
}

async function writeCoords(page, text) {
  await page.evaluate(`(() => {
    const input = document.querySelector('${byId("coords-go-input")}');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "${text}");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(200);
}

async function openTool(page, id) {
  if (!(await page.evaluate(`document.querySelector('${byId(id)}') !== null`))) {
    await touch(page, byId("cut-legend-open"));
  }
  return touch(page, byId(id));
}

const cropped = `(() => {
  const edge = (element) => element.getBoundingClientRect();
  const inside = (one, box) => one.left >= box.left - 0.5 && one.right <= box.right + 0.5
    && one.top >= box.top - 0.5 && one.bottom <= box.bottom + 0.5;
  const apart = (one, box) => one.left >= box.right || one.right <= box.left
    || one.top >= box.bottom - 0.5 || one.bottom <= box.top + 0.5;
  const line = document.querySelector(".births-lots");
  const lots = line === null ? [] : [...line.querySelectorAll(".birth-lot, .births-left")];
  const said = (one) => one.textContent.trim();
  const found = lots.filter((one) => {
    const boxes = [line, one.closest(".births-others") ?? line].map(edge);
    return !boxes.some((box) => apart(edge(one), box)) && !boxes.every((box) => inside(edge(one), box));
  }).map((one) => said(one) + " coupé");
  if (lots.length > 0 && !inside(edge(lots[0]), edge(line))) found.push(said(lots[0]) + " pas en entier");
  const rest = document.querySelector(".births-rest");
  if (rest !== null) {
    const hidden = [...rest.querySelectorAll(".birth-lot")].some((one) => apart(edge(one), edge(line)));
    if ((getComputedStyle(rest.querySelector(".births-more")).top === "0px") !== hidden) found.push("« … » ne dit pas les lots cachés");
  }
  for (const row of document.querySelectorAll(".birth-list li")) {
    const [lot, left] = [...row.children].map(edge);
    if (lot.right > left.left || left.right > edge(row).right + 0.5) found.push(said(row) + " déborde");
  }
  return found;
})()`;

module.exports = {
  NOTE,
  back,
  cropped,
  FROZEN,
  SIZES,
  SLOW,
  TRIPS,
  TIER,
  alone,
  openArmy,
  openMap,
  openTool,
  byId,
  closeSheet,
  count,
  drag,
  key,
  keyboard,
  layout,
  noteWrong,
  openBuilding,
  reveal,
  shoot,
  shooter,
  textOf,
  touch,
  writeCoords,
};
