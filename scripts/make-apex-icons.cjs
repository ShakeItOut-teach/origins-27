// Fabrique les vignettes des APEX en unité de combat (ADR 0116) : pour chaque lignée, sa gravure
// (`public/apex/<lignée>.webp`) recadrée sur l'animal, retournée tête à droite comme les cellules
// filles, son plus grand côté sur 44 points de 48, dans un carré de 64 px (deux fois la plus
// grande icône, 32 px). Elles vont dans `public/apex/icon/`. La grande gravure reste pour les
// planches ; une icône de 24 px ne la charge plus.
// Aucune bibliothèque : le navigateur sans fenêtre de la vidéo fait le dessin.
// À relancer si une gravure change : `node scripts/make-apex-icons.cjs`.
const fs = require("node:fs");
const path = require("node:path");
const { open } = require("./video/navigateur.cjs");

const PUBLIC = path.resolve(__dirname, "..", "packages", "client", "public", "apex");
const OUT = path.join(PUBLIC, "icon");
/** Le côté de la vignette, et la part qu'y prend l'animal. */
const SIDE = 64;
const FILL = 44 / 48;
/** Un point compte dans l'animal au-delà de cette opacité (sur 255) : le fond est retiré. */
const SOLID = 90;
const QUALITY = 0.9;

/** Le dessin, dans la page : mesurer l'animal, le recadrer, le réduire par moitiés, le retourner. */
const draw = (dataUrl) => `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify(dataUrl)};
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const full = document.createElement("canvas");
  full.width = W; full.height = H;
  const g = full.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const a = g.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (a[(y * W + x) * 4 + 3] > ${SOLID}) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const scale = (${SIDE} * ${FILL}) / Math.max(w, h);
  // Réduire par moitiés : une seule grande réduction perdrait le trait fin de la gravure.
  const dw = w * scale, dh = h * scale;
  let source = full, sx = x0, sy = y0, sw = w, sh = h;
  while (sw / 2 >= dw) {
    const half = document.createElement("canvas");
    half.width = Math.ceil(sw / 2); half.height = Math.ceil(sh / 2);
    const hg = half.getContext("2d");
    hg.imageSmoothingQuality = "high";
    hg.drawImage(source, sx, sy, sw, sh, 0, 0, half.width, half.height);
    source = half; sx = 0; sy = 0; sw = half.width; sh = half.height;
  }
  const out = document.createElement("canvas");
  out.width = ${SIDE}; out.height = ${SIDE};
  const og = out.getContext("2d");
  og.imageSmoothingQuality = "high";
  og.translate(${SIDE}, 0);
  og.scale(-1, 1);
  og.drawImage(source, sx, sy, sw, sh, (${SIDE} - dw) / 2, (${SIDE} - dh) / 2, dw, dh);
  return out.toDataURL("image/webp", ${QUALITY});
})()`;

(async () => {
  const lineages = fs
    .readdirSync(PUBLIC)
    .filter((name) => name.endsWith(".webp"))
    .map((name) => name.replace(/\.webp$/, ""));
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(9361);
  try {
    const page = await browser.page({ width: 200, height: 200 });
    for (const lineage of lineages) {
      const bytes = fs.readFileSync(path.join(PUBLIC, `${lineage}.webp`));
      const made = await page.evaluate(draw(`data:image/webp;base64,${bytes.toString("base64")}`));
      const webp = Buffer.from(made.replace(/^data:image\/webp;base64,/, ""), "base64");
      fs.writeFileSync(path.join(OUT, `${lineage}.webp`), webp);
      console.log(`${lineage} : ${String(Math.round(webp.length / 102.4) / 10)} Ko`);
    }
  } finally {
    await browser.close();
  }
})();
