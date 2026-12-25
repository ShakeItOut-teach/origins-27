const { byId } = require("./gestes.cjs");

const PANEL = `document.querySelector('${byId("donation-panel")}')`;

const LINES = ".donation-worth, .donation-gauge, .donation-deal, .donation-word";
const ROWS =
  ".donation-day, .donation-deal, .donation-worth, .donation-head, .donation-gauge, .troop-refusal";

const measure = `(() => {
  const panel = ${PANEL};
  const page = document.querySelector(".alliance-techs");
  if (panel === null || page === null) return null;
  const box = (element) => element.getBoundingClientRect();
  const short = innerHeight < 480;
  const found = [];
  const within = box(panel);
  for (const one of page.querySelectorAll("*")) {
    if (one.closest("svg, .voice-only") !== null || one.matches("input")) continue;
    const part = box(one);
    if (part.width === 0) continue;
    const limit = one.closest(".donation-panel") === null ? box(page) : within;
    if (part.right > limit.right + 1 || part.left < limit.left - 1)
      found.push("dépasse : " + (one.className || one.tagName) + " " + one.textContent.slice(0, 30));
    if (one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).display !== "inline")
      found.push("coupé : " + one.className + " " + one.textContent.slice(0, 40));
    if (one.matches("${LINES}") && one.scrollHeight > one.clientHeight + 1)
      found.push("ligne trop haute : " + one.className + " " + one.textContent.slice(0, 40));
  }
  for (const row of page.querySelectorAll("${ROWS}")) {
    const parts = [...row.children].map(box).filter((one) => one.width > 0);
    parts.slice(1).forEach((part, index) => {
      const before = parts[index];
      if (part.top < before.bottom && part.left < before.right + 3)
        found.push("se touchent : " + row.className + " " + row.textContent.slice(0, 40));
    });
  }
  for (const button of page.querySelectorAll("button")) {
    const part = box(button);
    if (part.height < 43.5 || part.width < 43.5) found.push("petit : " + button.className);
  }
  const tabs = document.querySelector(".edge-tabs");
  const rail = box(tabs);
  if (panel.querySelector(".legend") === null && rail.bottom > within.top && rail.right > within.left && rail.left < within.right)
    found.push("les rubriques passent sous le panneau");
  const cut = [...tabs.children].some((tab) =>
    box(tab).top < rail.bottom - 12 && box(tab).bottom > rail.bottom + 12);
  if (tabs.scrollHeight > tabs.clientHeight + 1 && !cut) found.push("rubriques cachées sans signe");
  if (tabs.clientHeight < 60) found.push("la colonne des rubriques n'a plus de place");
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page défile de côté");
  const floor = innerWidth < 1100 ? box(document.querySelector(".tabbar")).top : innerHeight;
  if (!short && Math.abs(within.bottom - floor) > 1) found.push("le panneau ne touche pas le bas");
  if (short && within.top < box([...page.querySelectorAll(".tech-row")].at(-1)).bottom)
    found.push("écran court : le panneau ne suit pas la liste");
  const go = document.querySelector(".donation-go");
  return {
    found: [...new Set(found)],
    head: Math.round(within.bottom - box(panel.querySelector(".donation-head")).top),
    day: Math.round(box(page.querySelector(".donation-day")).height),
    go: go === null ? null : Math.round(within.bottom - box(go).top),
  };
})()`;

const firstShown = `(() => {
  scrollTo(0, 0);
  const head = document.querySelector(".tech-head").getBoundingClientRect();
  return Math.round(${PANEL}.getBoundingClientRect().top - head.bottom);
})()`;

const underPanel = `(() => {
  document.scrollingElement.scrollTo(0, 99_999);
  const last = [...document.querySelectorAll(".tech-row")].at(-1).getBoundingClientRect();
  return Math.round(${PANEL}.getBoundingClientRect().top - last.bottom);
})()`;

const poseNote = `(() => {
  const note = document.createElement("div");
  note.className = "loss is-good";
  note.dataset.testid = "essai-note";
  note.innerHTML = '<strong>Chasse rentrée</strong><span>Pertes : 2</span>'
    + '<button type="button" class="glyph-close" aria-label="Fermer"></button>';
  document.querySelector(".notes").append(note);
  document.scrollingElement.scrollTo(0, 99_999);
})()`;

const noteShown = `(() => {
  document.scrollingElement.scrollTo(0, 99_999);
  const note = document.querySelector('${byId("essai-note")}');
  const close = note.querySelector("button");
  const { x, y, width, height } = close.getBoundingClientRect();
  const found = [];
  const panel = ${PANEL}.getBoundingClientRect();
  const { top, bottom, left, right } = note.getBoundingClientRect();
  if (bottom > panel.top && top < panel.bottom && left < panel.right && right > panel.left)
    found.push("la note du moment passe sous le panneau");
  if (document.elementFromPoint(x + width / 2, y + height / 2) !== close)
    found.push("la croix de la note ne se touche pas");
  return found;
})()`;

const dayShown = `(() => {
  const day = document.querySelector('${byId("donation-day")}').getBoundingClientRect();
  const bar = document.querySelector(".counters").getBoundingClientRect();
  const panel = ${PANEL}.getBoundingClientRect();
  const found = [];
  if (scrollY < 40) found.push("la page n'a pas défilé");
  if (day.top < bar.bottom - 1) found.push("les trois chiffres du jour passent sous l'en-tête");
  for (const figure of document.querySelectorAll(".donation-day .donation-figure")) {
    const { x, y, width, height } = figure.getBoundingClientRect();
    if (document.elementFromPoint(x + width / 2, y + height / 2)?.closest(".donation-day") == null)
      found.push("un chiffre du jour est caché : " + figure.textContent);
  }
  if (innerHeight >= 480 && day.bottom > panel.top)
    found.push("les trois chiffres du jour passent sous le panneau");
  return found;
})()`;

const creditsLand = `(() => {
  const count = document.querySelector('${byId("counter-credits")}').getBoundingClientRect();
  const grains = [...document.querySelectorAll(".flight-credits")].map((grain) => ({
    x: parseFloat(grain.style.left) + parseFloat(grain.style.getPropertyValue("--dx")),
    y: parseFloat(grain.style.top) + parseFloat(grain.style.getPropertyValue("--dy")),
  }));
  if (grains.length !== 3) return ["trois grains de crédits attendus, " + grains.length + " en vol"];
  return grains.every(({ x, y }) =>
    x >= count.left - 2 && x <= count.right + 2 && y >= count.top - 2 && y <= count.bottom + 2)
    ? [] : ["les crédits ne finissent pas sur leur compte"];
})()`;

const focused = `(() => {
  const row = document.activeElement;
  if (!row.matches(".tech-row")) return null;
  const { top, bottom } = row.getBoundingClientRect();
  const day = document.querySelector('${byId("donation-day")}').getBoundingClientRect();
  const panel = innerHeight < 480 ? innerHeight : ${PANEL}.getBoundingClientRect().top;
  return { id: row.dataset.testid, seen: top >= day.bottom - 1 && bottom <= panel + 1 };
})()`;

module.exports = {
  creditsLand,
  dayShown,
  firstShown,
  focused,
  measure,
  noteShown,
  poseNote,
  underPanel,
};
