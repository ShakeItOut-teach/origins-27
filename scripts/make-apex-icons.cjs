// Fabrique les vignettes des APEX en unité de combat (ADR 0116) : pour chaque lignée, sa gravure
// (`public/apex/<lignée>.webp`) recadrée sur l'animal, retournée tête à droite comme les cellules
// filles, son plus grand côté sur 44 points de 48, dans un carré de 64 px (deux fois la plus
// grande icône, 32 px). Elles vont dans `public/apex/icon/`. La grande gravure reste pour les
// planches ; une icône de 24 px ne la charge plus.
// Aucune bibliothèque : le navigateur sans fenêtre de la vidéo fait le dessin.
// À relancer si une gravure change : `node scripts/make-apex-icons.cjs`.
const fs = require("node:fs");
const path = require("node:path");
const { kilobytes, writeReduced } = require("./reduire-image.cjs");
const { open } = require("./video/navigateur.cjs");

const PUBLIC = path.resolve(__dirname, "..", "packages", "client", "public", "apex");
const OUT = path.join(PUBLIC, "icon");
/** Le côté de la vignette, et la part qu'y prend l'animal. */
const SIDE = 64;
const FILL = 44 / 48;
/** Un point compte dans l'animal au-delà de cette opacité (sur 255) : le fond est retiré. */
const SOLID = 90;
const QUALITY = 0.9;

const frame = (image, reduce, { side, fill, solid, quality }) => {
  const W = image.naturalWidth;
  const H = image.naturalHeight;
  const full = document.createElement("canvas");
  full.width = W;
  full.height = H;
  const drawn = full.getContext("2d", { willReadFrequently: true });
  drawn.drawImage(image, 0, 0);
  const pixels = drawn.getImageData(0, 0, W, H).data;
  let [x0, y0, x1, y1] = [W, H, -1, -1];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (pixels[(y * W + x) * 4 + 3] <= solid) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  const [aw, ah] = [x1 - x0 + 1, y1 - y0 + 1];
  const scale = (side * fill) / Math.max(aw, ah);
  const [w, h] = [aw * scale, ah * scale];
  const place = { x: (side - w) / 2, y: (side - h) / 2, w, h };
  return reduce(full, [x0, y0, aw, ah], {
    ...{ width: side, height: side, mirror: true, quality },
    ...place,
  });
};

(async () => {
  const lineages = fs
    .readdirSync(PUBLIC)
    .filter((name) => name.endsWith(".webp"))
    .map((name) => name.replace(/\.webp$/, ""));
  const browser = await open(9361);
  try {
    const page = await browser.page({ width: 200, height: 200 });
    for (const lineage of lineages) {
      const length = await writeReduced(
        page,
        path.join(PUBLIC, `${lineage}.webp`),
        path.join(OUT, `${lineage}.webp`),
        frame,
        { side: SIDE, fill: FILL, solid: SOLID, quality: QUALITY },
      );
      console.log(`${lineage} : ${kilobytes(length)} Ko`);
    }
  } finally {
    await browser.close();
  }
})();
