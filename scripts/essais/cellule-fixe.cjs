// Essai de navigateur : la page de la Cellule ne défile jamais (le propriétaire, 20/12/2026 ;
// ADR 0149). Il ouvre le vrai jeu dans un navigateur sans fenêtre (Edge ou Chrome déjà installé,
// piloté par scripts/video/navigateur.cjs, sans bibliothèque), dans la partie d'essai de
// l'appareil (`?vitesse=60`, jamais la vraie partie), force un palier, puis mesure.
//
// Lancer : un serveur du jeu qui tourne (`pnpm dev`), puis
//   node scripts/essais/cellule-fixe.cjs [adresse] [dossier des captures] [cas]
// L'adresse par défaut est http://127.0.0.1:5173. Sort en erreur si un cas échoue.
//
// Chaque cas vérifie, sur la Cellule :
// - la page ne défile pas, même d'un pixel (hauteur à défiler <= hauteur visible) ;
// - une note du moment est montrée (la vraie, ou une note de la même sorte posée par l'essai) et
//   ne cache ni le noyau ni la barre des onglets ;
// - les couleurs ouvertes (une fiche par-dessus le bas de l'écran, ADR 0152, décision 16), la lame
//   garde sa place et sa taille, au demi-pixel près.
const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;

const SIZES = [
  [320, 568],
  [375, 667],
  [375, 812],
  [390, 844],
  [412, 900],
  [768, 1024],
  [1280, 800],
  [1440, 900],
];
// Le palier 0, le palier des alliances (la note « Vous êtes recruté »), le dernier palier.
const TIERS = [0, 9, 12];
// `riche` : assez de ressources pour que le prochain pas se montre ; `legende` : le « ? » ouvert ;
// `tableau` : la vue en tableau ; `menu` : le menu du noyau ouvert ; `couleurs` : la fiche des
// couleurs ouverte depuis ce menu.
const VARIANTS = ["repos", "riche", "legende", "tableau", "menu", "couleurs", "file", "fiche"];
const ROWS = [
  [375, 812],
  [380, 844],
  [390, 844],
  [393, 844],
  [400, 844],
];
const SHORT = 660;
const ORDERS = ["vacuole", "mitochondrion", "cilia", "wall"];
const QUEUED = `
  state.construction = {
    organelle: "nucleus", toLevel: 5, endsAt: Date.now() + 3_600_000, helped: false,
  };
  state.buildQueue = ${JSON.stringify(ORDERS)}.map((organelle) => ({
    organelle, toLevel: 3, paid: { sugar: 0, bricks: 0, proteins: 0 },
  }));`;
const CHANGES = {
  riche: "state.resources = { ...state.resources, sugar: 1e13, bricks: 1e13, proteins: 1e13 };",
  file: QUEUED,
  fiche: QUEUED,
  rangee: `${QUEUED}
    state.resources = { ...state.resources, sugar: 1e13, bricks: 1e13, proteins: 1e13 };
    for (const id of Object.keys(state.organelles)) state.organelles[id] = 11;
    state.organelles.nucleus = 15;
    state.construction.toLevel = 16;
    for (const one of state.buildQueue) one.toLevel = 12;`,
};
const resting = new Map();
const CASES = [
  ...SIZES.flatMap((size) =>
    TIERS.flatMap((tier) =>
      (tier === 0 ? ["repos"] : VARIANTS).map((variant) => [size, tier, variant]),
    ),
  ),
  ...ROWS.map((size) => [size, 9, "rangee"]),
].filter((one) => one.join("-").includes(process.argv[4] ?? ""));
if (CASES.length === 0) throw new Error(`Aucun cas ne contient « ${process.argv[4] ?? ""} ».`);

/** La boîte de la lame à l'écran, ou null si elle n'y est pas. */
const slideBox = `(() => {
  const found = document.querySelector(".slide:not(.is-away) .slide-field");
  if (!found) return null;
  const { top, left, width, height } = found.getBoundingClientRect();
  return { top, left, width, height };
})()`;

/** Une note du moment de la même sorte que celle du recrutement, si le jeu n'en montre aucune. */
const ensureNote = `(() => {
  if (document.querySelector(".loss")) return "vraie";
  const note = document.createElement("div");
  note.className = "loss is-good";
  note.setAttribute("role", "status");
  note.dataset.testid = "essai-note";
  note.innerHTML = "<strong>Vous êtes recruté par</strong><span>[ESS] Essai</span>";
  (document.querySelector(".notes") ?? document.querySelector("main.page")).appendChild(note);
  return "posée";
})()`;

const measure = `(() => {
  const root = document.scrollingElement;
  const main = document.querySelector("main.page");
  const box = (selector) => {
    const found = document.querySelector(selector);
    if (!found || found.getClientRects().length === 0) return null;
    const { top, bottom, left, right } = found.getBoundingClientRect();
    return { top, bottom, left, right };
  };
  const tabs = box(".tabbar");
  // La barre des onglets n'est en bas qu'au téléphone et à la tablette ; à l'ordinateur, c'est un
  // rail à gauche : seul le bas de l'écran borne alors la page.
  const floor = tabs && tabs.top > innerHeight / 2 ? tabs.top : innerHeight;
  const nucleus = box('.slide:not(.is-away) [aria-haspopup="menu"]');
  let nucleusHidden = false;
  if (nucleus) {
    const x = (nucleus.left + nucleus.right) / 2;
    const y = (nucleus.top + nucleus.bottom) / 2;
    nucleusHidden = document.elementFromPoint(x, y)?.closest(".loss") != null;
  }
  const notes = [...document.querySelectorAll(".loss")].map((note) => note.getBoundingClientRect());
  const overTabs =
    tabs !== null &&
    notes.some((note) => note.bottom > tabs.top && note.top < tabs.bottom && note.right > tabs.left && note.left < tabs.right);
  // null : absent de la page ; sinon, entier à l'écran ou non.
  const shown = (selector) => {
    const part = box(selector);
    return part === null ? null : part.top >= 0 && part.bottom <= floor + 0.5;
  };
  return {
    scroll: [root.scrollHeight, root.clientHeight],
    mainScroll: [main.scrollHeight, main.clientHeight],
    notes: notes.length,
    nucleusHidden,
    overTabs,
    slideShown: shown('.slide:not(.is-away)'),
    tableShown: shown(".slide-table"),
    captionShown: shown('[data-testid="cell-caption"]'),
    legendShown: shown('[data-testid="cell-legend"] .legend-button'),
  };
})()`;

function expected(height, tier, variant) {
  const table = variant === "tableau";
  return {
    slideShown: !table,
    tableShown: table,
    captionShown: !table && height >= SHORT,
    legendShown: tier >= 1,
  };
}

const inTheRow = `(() => {
  const box = (selector) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
  const rounds = [...document.querySelectorAll('[data-testid="queue-round"]')];
  const last = rounds.at(-1)?.lastElementChild.getBoundingClientRect() ?? null;
  const step = document.querySelector('[data-testid="next-step"]');
  if (last === null || step === null) return null;
  const row = box('[data-testid="cell-more"]');
  const own = step.getBoundingClientRect();
  return {
    rounds: rounds.length,
    digits: step.textContent.trim().length,
    gap: own.left - last.right,
    room: row.right - own.right,
  };
})()`;

const underSheet = (id) => `(() => {
  const organelle = document.querySelector('[data-testid="slot-${id}"]');
  const own = organelle.getBoundingClientRect();
  const sheet = document.querySelector('[data-testid="slide-tools"]').getBoundingClientRect();
  const field = document.querySelector(".slide:not(.is-away) .slide-field").getBoundingClientRect();
  const at = document.elementFromPoint(own.left + own.width / 2, own.bottom - 4);
  return {
    chosen: document.querySelector('[data-testid="slide-color-original"]') !== null,
    over: Math.round(field.bottom - sheet.top),
    hidden: Math.max(0, Math.round(own.bottom - sheet.top)),
    high: Math.round(own.height),
    touched: at !== null && organelle.contains(at),
  };
})()`;

async function oneCase(browser, [width, height], tier, variant) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  try {
    await openTrial(page, {
      base: BASE,
      tier,
      change: CHANGES[variant] ?? "",
      local: { "o27.cellule-vue.v1": variant === "tableau" ? "table" : "world" },
    });
    const note = await page.evaluate(ensureNote);
    await sleep(400);
    let legendTapped = true;
    let legendOpen = true;
    if (variant === "legende") {
      legendTapped = await page.tap('[data-testid="cell-legend"] .legend-button');
      await sleep(300);
      legendOpen = await page.evaluate(
        `document.querySelector('[data-testid="cell-legend"] .legend') !== null`,
      );
    }
    const before = await page.evaluate(slideBox);
    if (variant === "menu" || variant === "couleurs") {
      await page.evaluate(`document.querySelector('.slide [aria-haspopup="menu"]')
        ?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))`);
      await sleep(400);
    }
    let sheetOpen = true;
    if (variant === "couleurs") {
      await page.tap('[data-testid="nucleus-menu-colors"]');
      await sleep(1200);
      sheetOpen = await page.evaluate(
        `document.querySelector('[data-testid="slide-tools"]') !== null`,
      );
    }
    const covered = [];
    let hidden = "";
    if (variant === "couleurs" && sheetOpen) {
      await page.tap('[data-testid="slot-ribosome"]');
      await sleep(400);
      const seat = await page.evaluate(underSheet("ribosome"));
      if (!seat.chosen) covered.push("l'organite du bas ne se choisit pas au toucher");
      if (height < SHORT) hidden = `, caché ${String(seat.hidden)} px sur ${String(seat.high)}`;
      else if (seat.over > 0 || !seat.touched)
        covered.push(`la fiche des couleurs cache ${String(seat.over)} px de la plaque`);
    }
    if (variant === "rangee") {
      const row = await page.evaluate(inTheRow);
      if (row === null || row.rounds !== ORDERS.length || row.digits !== 2)
        covered.push(`la rangée n'est pas pleine (${JSON.stringify(row)})`);
      else if (row.gap <= 0 || row.room < 0)
        covered.push(`la file et le prochain pas se touchent (${JSON.stringify(row)})`);
    }
    const queued = variant === "file" || variant === "fiche";
    if (variant === "fiche") {
      await page.tap('[data-testid="queue-open"]');
      await sleep(600);
    }
    const lines = await page.evaluate(
      `document.querySelectorAll('[data-testid="${variant === "fiche" ? "build-queue-line" : "queue-round"}"]').length`,
    );
    const after = await page.evaluate(slideBox);
    const place = `${String(width)}x${String(height)}-${String(tier)}`;
    if (variant === "repos") resting.set(place, after);
    const rest = queued ? resting.get(place) : before;
    const seen = await page.evaluate(measure);
    const name = `${String(width)}x${String(height)}-palier${String(tier)}-${variant}`;
    if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(88));
    const failures = [...(await tierProblems(page, tier)), ...covered];
    if (seen.scroll[0] > seen.scroll[1])
      failures.push(`la page défile (${seen.scroll.join(" / ")})`);
    if (seen.mainScroll[0] > seen.mainScroll[1])
      failures.push(`la page déborde (${seen.mainScroll.join(" / ")})`);
    if (seen.notes === 0) failures.push("aucune note montrée");
    if (seen.nucleusHidden) failures.push("une note cache le noyau");
    if (seen.overTabs) failures.push("une note cache la barre des onglets");
    if (!legendTapped) failures.push("le « ? » de la légende est absent : rien à ouvrir");
    if (!legendOpen) failures.push("le « ? » de la légende ne s'ouvre pas au toucher");
    if (!sheetOpen) failures.push("la fiche des couleurs ne s'est pas ouverte");
    if (queued && lines !== ORDERS.length) failures.push(`${String(lines)} chantiers montrés`);
    const moved =
      rest !== null &&
      after !== null &&
      ["top", "left", "width", "height"].some((side) => Math.abs(rest[side] - after[side]) > 0.5);
    if (moved)
      failures.push(`la lame a bougé (${JSON.stringify(rest)} → ${JSON.stringify(after)})`);
    for (const [part, needed] of Object.entries(expected(height, tier, variant))) {
      if (seen[part] === false) failures.push(`${part} : coupé par le bas de l'écran`);
      if (needed && seen[part] === null) failures.push(`${part} : absent de la page`);
    }
    return { name, note: `${note}${hidden}`, failures };
  } finally {
    await page.close();
  }
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(9351);
  let failed = 0;
  try {
    for (const [size, tier, variant] of CASES) {
      const result = await oneCase(browser, size, tier, variant);
      if (result.failures.length > 0) failed += 1;
      console.log(
        `${result.failures.length === 0 ? "ok  " : "ÉCHEC"} ${result.name} (note ${result.note})` +
          (result.failures.length === 0 ? "" : ` : ${result.failures.join(" ; ")}`),
      );
    }
  } finally {
    await browser.close();
  }
  console.log(
    failed === 0 ? "Tous les cas tiennent sans défiler." : `${String(failed)} cas en échec.`,
  );
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
