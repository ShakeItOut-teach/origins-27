// Fabrique les petites copies des gravures, pour qu'un écran ne charge pas plus grand qu'il ne
// montre : le médaillon d'un héros (40 points, `.hero-medal` de Heroes.css ; 120 px de large
// suffisent jusqu'à un écran de densité 3) dans
// `public/heros/medaillon/`, et l'APEX de l'arrivée en 640 px de large (320 points au téléphone)
// dans `public/apex/640/`. Les grandes gravures restent pour les planches.
// Aucune bibliothèque : le navigateur sans fenêtre de la vidéo fait le dessin, comme
// `make-apex-icons.cjs`. À relancer si une gravure change : `node scripts/make-small-gravures.cjs`.
const fs = require("node:fs");
const path = require("node:path");
const { open } = require("./video/navigateur.cjs");

const PUBLIC = path.resolve(__dirname, "..", "packages", "client", "public");
const QUALITY = 0.86;

/** Ce qu'il faut fabriquer : la gravure source, la copie, sa largeur. */
const heroes = fs
  .readdirSync(path.join(PUBLIC, "heros"))
  .filter((name) => name.startsWith("heros-") && name.endsWith(".webp"))
  .map((name) => ({ from: `heros/${name}`, to: `heros/medaillon/${name}`, width: 120 }));
const JOBS = [
  ...heroes,
  { from: "apex/tyrannosaur.webp", to: "apex/640/tyrannosaur.webp", width: 640 },
];

/** Le dessin, dans la page : réduire par moitiés (le trait fin de la gravure reste), puis à la largeur. */
const draw = (dataUrl, width) => `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify(dataUrl)};
  await img.decode();
  let source = img, sw = img.naturalWidth, sh = img.naturalHeight;
  const dw = ${String(width)}, dh = Math.round((sh * dw) / sw);
  while (sw / 2 >= dw) {
    const half = document.createElement("canvas");
    half.width = Math.ceil(sw / 2); half.height = Math.ceil(sh / 2);
    const hg = half.getContext("2d");
    hg.imageSmoothingQuality = "high";
    hg.drawImage(source, 0, 0, sw, sh, 0, 0, half.width, half.height);
    source = half; sw = half.width; sh = half.height;
  }
  const out = document.createElement("canvas");
  out.width = dw; out.height = dh;
  const og = out.getContext("2d");
  og.imageSmoothingQuality = "high";
  og.drawImage(source, 0, 0, sw, sh, 0, 0, dw, dh);
  return out.toDataURL("image/webp", ${String(QUALITY)});
})()`;

(async () => {
  const browser = await open(9362);
  try {
    const page = await browser.page({ width: 200, height: 200 });
    for (const job of JOBS) {
      const bytes = fs.readFileSync(path.join(PUBLIC, job.from));
      const made = await page.evaluate(
        draw(`data:image/webp;base64,${bytes.toString("base64")}`, job.width),
      );
      const webp = Buffer.from(made.replace(/^data:image\/webp;base64,/, ""), "base64");
      fs.mkdirSync(path.dirname(path.join(PUBLIC, job.to)), { recursive: true });
      fs.writeFileSync(path.join(PUBLIC, job.to), webp);
      console.log(`${job.to} : ${String(Math.round(webp.length / 102.4) / 10)} Ko`);
    }
  } finally {
    await browser.close();
  }
})();
