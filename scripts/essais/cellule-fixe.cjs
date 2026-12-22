// Essai de navigateur : la page de la Cellule ne défile jamais (le propriétaire, 20/12/2026 ;
// ADR 0149). Il ouvre le vrai jeu dans un navigateur sans fenêtre (Edge ou Chrome déjà installé,
// piloté par scripts/video/navigateur.cjs, sans bibliothèque), dans la partie d'essai de
// l'appareil (`?vitesse=60`, jamais la vraie partie), force un palier, puis mesure.
//
// Lancer : un serveur du jeu qui tourne (`pnpm dev`), puis
//   node scripts/essais/cellule-fixe.cjs [adresse] [dossier des captures]
// L'adresse par défaut est http://127.0.0.1:5173. Sort en erreur si un cas échoue.
//
// Chaque cas vérifie, sur la Cellule :
// - la page ne défile pas, même d'un pixel (hauteur à défiler <= hauteur visible) ;
// - une note du moment est montrée (la vraie, ou une note de la même sorte posée par l'essai) et
//   ne cache ni le noyau ni la barre des onglets ;
// - la lame, sa légende et le « ? » restent entiers à l'écran, au-dessus de la barre des onglets ;
// - les couleurs ouvertes (une fiche par-dessus le bas de l'écran, ADR 0152, décision 16), la lame
//   garde sa place et sa taille, au demi-pixel près.
const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;

const SIZES = [
  [375, 667],
  [375, 812],
  [390, 844],
  [768, 1024],
  [1280, 800],
  [1440, 900],
];
// Le palier 0, le palier des alliances (la note « Vous êtes recruté »), le dernier palier.
const TIERS = [0, 9, 12];
// `riche` : assez de ressources pour que le prochain pas se montre ; `legende` : le « ? » ouvert ;
// `tableau` : la vue en tableau ; `menu` : le menu du noyau ouvert ; `couleurs` : la fiche des
// couleurs ouverte depuis ce menu.
const VARIANTS = ["repos", "riche", "legende", "tableau", "menu", "couleurs"];

/** La boîte de la lame à l'écran, ou null si elle n'y est pas. */
const slideBox = `(() => {
  const found = document.querySelector(".slide:not(.is-away) .slide-field");
  if (!found) return null;
  const { top, left, width, height } = found.getBoundingClientRect();
  return { top, left, width, height };
})()`;

/**
 * Avant chaque page : une partie neuve, puis le palier et les réglages voulus, avant le jeu.
 * Trois clés sont recopiées du client, et rien ne suit leur nom tout seul :
 * - `o27.partie-essai.v1` (`TRIAL_SAVE_KEY`, packages/client/src/game/speed.ts) : si elle
 *   change, le palier n'est plus forcé, et le contrôle du palier échoue (« palier … au lieu
 *   de … ») ;
 * - `o27.cellule-vue.v1` (`CELL_VIEW_KEY`, packages/client/src/game/slideLook.ts) : si elle
 *   change, la vue retombe sur le monde ; seule la variante « tableau » échoue (« tableShown :
 *   absent de la page ») ;
 * - `o27.langue` (`LANG_KEY`, packages/client/src/game/text.ts) : si elle change, la page
 *   prend la langue de l'appareil, et aucun contrôle ne le voit.
 */
const prepare = `(() => {
  const want = sessionStorage.getItem("essai-palier");
  if (want !== null) {
    const raw = localStorage.getItem("o27.partie-essai.v1");
    if (raw) {
      const state = JSON.parse(raw);
      state.tier = Number(want);
      if (sessionStorage.getItem("essai-riche") === "1") {
        state.resources = { ...state.resources, sugar: 1e13, bricks: 1e13, proteins: 1e13 };
      }
      localStorage.setItem("o27.partie-essai.v1", JSON.stringify(state));
    }
    return;
  }
  if (sessionStorage.getItem("essai")) return;
  localStorage.clear();
  localStorage.setItem("o27.langue", "fr");
  sessionStorage.setItem("essai", "1");
})();`;

/** Referme ce qui s'ouvre seul au retour (le bilan, une carte) : on veut la page dessous. */
const closeWindows = `(() => {
  const open = document.querySelector("dialog[open], .veil, [role=dialog]");
  if (!open) return false;
  const button =
    [...open.querySelectorAll("button")].find((one) => /Continuer|Continue/.test(one.textContent)) ??
    open.querySelector(".glyph-close, .close");
  button?.click();
  return true;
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
    if (!found) return null;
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
    tier: main?.dataset.tier,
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

/**
 * Ce qui doit être à l'écran, selon le cas : la lame et sa légende hors du tableau, le tableau
 * dans sa vue, le « ? » dès le palier 1 (il vient avec les emplacements, table de déblocage).
 */
function expected(tier, variant) {
  const table = variant === "tableau";
  return {
    slideShown: !table,
    tableShown: table,
    captionShown: !table,
    legendShown: tier >= 1,
  };
}

async function oneCase(browser, [width, height], tier, variant) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  try {
    await page.before(prepare);
    await page.goto(`${BASE}/?vitesse=60`);
    await sleep(2500);
    for (const id of ["arrival-descend", "arrival-skip", "opening-start"]) {
      await page.tap(`[data-testid="${id}"]`);
      await sleep(500);
    }
    await sleep(600);
    await page.evaluate(`(() => {
      sessionStorage.setItem("essai-palier", "${String(tier)}");
      sessionStorage.setItem("essai-riche", "${variant === "riche" ? "1" : "0"}");
      localStorage.setItem("o27.cellule-vue.v1", "${variant === "tableau" ? "table" : "world"}");
    })()`);
    await page.goto(`${BASE}/`);
    await sleep(3000);
    for (let round = 0; round < 4; round++) {
      if (!(await page.evaluate(closeWindows))) break;
      await sleep(400);
    }
    const note = await page.evaluate(ensureNote);
    await sleep(400);
    let legendTapped = true;
    if (variant === "legende") {
      legendTapped = await page.tap('[data-testid="cell-legend"] .legend-button');
      await sleep(300);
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
    const after = await page.evaluate(slideBox);
    const seen = await page.evaluate(measure);
    const name = `${String(width)}x${String(height)}-palier${String(tier)}-${variant}`;
    if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(88));
    const failures = [];
    if (seen.tier !== String(tier))
      failures.push(`palier ${String(seen.tier)} au lieu de ${String(tier)}`);
    if (seen.scroll[0] > seen.scroll[1])
      failures.push(`la page défile (${seen.scroll.join(" / ")})`);
    if (seen.mainScroll[0] > seen.mainScroll[1])
      failures.push(`la page déborde (${seen.mainScroll.join(" / ")})`);
    if (seen.notes === 0) failures.push("aucune note montrée");
    if (seen.nucleusHidden) failures.push("une note cache le noyau");
    if (seen.overTabs) failures.push("une note cache la barre des onglets");
    if (!legendTapped) failures.push("le « ? » de la légende est absent : rien à ouvrir");
    if (!sheetOpen) failures.push("la fiche des couleurs ne s'est pas ouverte");
    const moved =
      before !== null &&
      after !== null &&
      ["top", "left", "width", "height"].some((side) => Math.abs(before[side] - after[side]) > 0.5);
    if (moved)
      failures.push(`la lame a bougé (${JSON.stringify(before)} → ${JSON.stringify(after)})`);
    for (const [part, needed] of Object.entries(expected(tier, variant))) {
      if (seen[part] === false) failures.push(`${part} : coupé par le bas de l'écran`);
      if (needed && seen[part] === null) failures.push(`${part} : absent de la page`);
    }
    return { name, note, failures };
  } finally {
    await page.close();
  }
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(9351);
  let failed = 0;
  try {
    for (const size of SIZES) {
      for (const tier of TIERS) {
        for (const variant of VARIANTS) {
          // Au palier 0, ni tableau, ni menu, ni « ? » (ADR 0150) : seul le repos s'essaie.
          if (tier === 0 && variant !== "repos") continue;
          const result = await oneCase(browser, size, tier, variant);
          if (result.failures.length > 0) failed += 1;
          console.log(
            `${result.failures.length === 0 ? "ok  " : "ÉCHEC"} ${result.name} (note ${result.note})` +
              (result.failures.length === 0 ? "" : ` : ${result.failures.join(" ; ")}`),
          );
        }
      }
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
