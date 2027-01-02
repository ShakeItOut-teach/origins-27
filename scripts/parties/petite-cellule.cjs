const PARTIES =
  'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="progressbar"], .forecast-scale, .hero-ticks, img, svg';
const MARGE_PX = 1.5;
const LOIN_PX = 6;
const VIDE_PX = 2;

const BARRES = ".counters, .page-tabs, .tabbar";

const PETITE_CELLULE = `(() => {
  const cible = document.querySelector("[data-tuto-ring]");
  if (cible === null) return null;
  const style = getComputedStyle(cible, "::after");
  if (style.content === "none" || Number(style.opacity) < 1) return null;
  const boite = cible.getBoundingClientRect();
  const echelle = cible.offsetWidth ? boite.width / cible.offsetWidth : 1;
  const cote = parseFloat(style.width);
  const centre = {
    x: boite.left + (cible.clientLeft + parseFloat(style.left) + cote / 2) * echelle,
    y: boite.top + (cible.clientTop + parseFloat(style.top) + cote / 2) * echelle,
  };
  const angle = ((parseFloat(style.rotate) || 0) - 35) * Math.PI / 180;
  const corps = [];
  for (let le = -15; le <= 13; le += 1) {
    const rayon = (le < 4 ? 6.5 : 2.5) * cote / 32;
    const bout = le < -9 ? Math.sqrt(Math.max(0, 1 - ((-9 - le) / 6.5) ** 2)) * rayon : rayon;
    const long = le * cote / 32;
    corps.push({ x: centre.x - Math.sin(angle) * long, y: centre.y + Math.cos(angle) * long, r: bout });
  }
  const loin = ({ x, y, r }, b) =>
    Math.hypot(x - Math.min(Math.max(x, b.left), b.right), y - Math.min(Math.max(y, b.top), b.bottom)) - r;
  const sur = (b, vide = -${String(MARGE_PX)}) => corps.some((rond) => loin(rond, b) < vide);
  const voile = cible.closest(".veil");
  const racine = voile ?? document.body;
  const vu = (un) => un.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const nom = (un) => un.dataset.testid ?? un.getAttribute("aria-label") ?? un.getAttribute("class") ?? un.tagName;
  const barre = voile === null ? cible.closest("${BARRES}") : null;
  const mur = barre?.getBoundingClientRect();
  const visible = (un, { left, top, right, bottom }) => {
    if (!barre || barre.contains(un) || left >= mur.right || right <= mur.left || top >= mur.bottom || bottom <= mur.top)
      return { left, top, right, bottom };
    if (top < mur.top) return { left, top, right, bottom: mur.top };
    return bottom > mur.bottom ? { left, top: mur.bottom, right, bottom } : null;
  };
  const couvre = (un, b, vide) => { const reste = visible(un, b); return reste !== null && sur(reste, vide); };
  const carte = cible.closest(".map-view");
  const sousLaCarte = (un) => {
    const coin = un.closest(".lens.is-aside");
    if (carte === null || coin === null) return false;
    const { left, top, width, height } = coin.getBoundingClientRect();
    return carte.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  };
  const caches = [];
  for (const un of racine.querySelectorAll('${PARTIES}')) {
    if (un === cible || un.contains(cible) || sousLaCarte(un)) continue;
    const b = un.getBoundingClientRect();
    const fond = !cible.contains(un) && b.left <= boite.left && b.top <= boite.top && b.right >= boite.right && b.bottom >= boite.bottom;
    if (b.width > 0 && !fond && vu(un) && couvre(un, b)) caches.push(nom(un));
  }
  const mots = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  const portee = document.createRange();
  while (mots.nextNode()) {
    const texte = mots.currentNode;
    const sien = cible.contains(texte);
    if (texte.textContent.trim() === "" || sousLaCarte(texte.parentElement) || (!sien && !/\\d/.test(texte.textContent))) continue;
    portee.selectNodeContents(texte);
    if ([...portee.getClientRects()].some((b) => couvre(texte.parentElement, b, sien ? ${String(VIDE_PX)} : undefined)) && vu(texte.parentElement)) caches.push("« " + texte.textContent.trim() + " »");
  }
  const dehors = corps.some(({ x, y, r }) => x + r < 0 || y + r < 0 || x - r > innerWidth || y - r > innerHeight);
  const rayon = boite.width / 2;
  const duRond = ({ x, y, r }) => Math.hypot(x - boite.left - rayon, y - boite.top - rayon) - rayon - r;
  const ecart = getComputedStyle(cible).borderRadius === "50%" ? duRond : (rond) => loin(rond, boite);
  const touche = Math.min(...corps.map(ecart)) <= ${String(LOIN_PX)};
  return { cible: nom(cible), caches, dehors, touche };
})()`;

const defautsDe = (vu) =>
  vu === null
    ? []
    : [
        ...vu.caches.map((quoi) => `cache ${quoi}`),
        ...(vu.dehors ? ["sort de l'écran"] : []),
        ...(vu.touche ? [] : ["ne touche pas sa cible"]),
      ];

const lirePetiteCellule = (page) => page.evaluate(PETITE_CELLULE).catch(() => null);

module.exports = { defautsDe, lirePetiteCellule };
