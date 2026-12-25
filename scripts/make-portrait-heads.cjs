const path = require("node:path");
const { writeReduced } = require("./reduire-image.cjs");
const { open } = require("./video/navigateur.cjs");

const PUBLIC = path.resolve(__dirname, "..", "packages", "client", "public");
const OUT = path.join(PUBLIC, "portrait");
const QUALITY = 0.8;
const SIZES = [
  { folder: "", side: 240 },
  { folder: "petit", side: 124 },
];
const MARGIN = 1.15;

const head = (x, y, part, flip = false) => ({ x, y, part: part * MARGIN, flip });

const HEADS = {
  "heros/heros-ammonite": head(0.6, 0.55, 0.8),
  "heros/heros-archelon": head(0.77, 0.52, 0.56),
  "heros/heros-basilosaurus": head(0.15, 0.52, 0.32, true),
  "heros/heros-bothriolepis": head(0.75, 0.56, 0.52),
  "heros/heros-coelacanthe": head(0.76, 0.5, 0.52),
  "heros/heros-dunkleosteus": head(0.75, 0.46, 0.56),
  "heros/heros-helicoprion": head(0.2, 0.46, 0.46, true),
  "heros/heros-ichtyosaure": head(0.24, 0.48, 0.5, true),
  "heros/heros-limule": head(0.62, 0.36, 0.84),
  "heros/heros-liopleurodon": head(0.76, 0.42, 0.52),
  "heros/heros-megalodon": head(0.76, 0.46, 0.52),
  "heros/heros-mosasaure": head(0.17, 0.55, 0.38, true),
  "heros/heros-plesiosaure": head(0.72, 0.36, 0.58),
  "heros/heros-tiktaalik": head(0.78, 0.36, 0.42),
  "apex/ankylosaur": head(0.21, 0.5, 0.42, true),
  "apex/brachiosaur": head(0.265, 0.17, 0.25, true),
  "apex/dromaeosaur": head(0.19, 0.27, 0.36, true),
  "apex/earlyBird": head(0.24, 0.36, 0.46, true),
  "apex/parasaurolophus": head(0.23, 0.27, 0.36, true),
  "apex/pterosaur": head(0.38, 0.36, 0.42, true),
  "apex/stegosaur": head(0.24, 0.52, 0.46, true),
  "apex/triceratops": head(0.24, 0.46, 0.44, true),
  "apex/tyrannosaur": head(0.2, 0.32, 0.34, true),
};

const frame = (image, reduce, { x, y, part, flip, size, quality }) => {
  const [w, h] = [image.naturalWidth, image.naturalHeight];
  const side = Math.round(w * part);
  const crop = document.createElement("canvas");
  crop.width = side;
  crop.height = side;
  const drawn = crop.getContext("2d");
  if (flip) {
    drawn.translate(side, 0);
    drawn.scale(-1, 1);
  }
  drawn.drawImage(image, side / 2 - w * x, side / 2 - h * y);
  return reduce(crop, [0, 0, side, side], { width: size, height: size, quality });
};

(async () => {
  const browser = await open(9363);
  try {
    const page = await browser.page({ width: 200, height: 200 });
    for (const { folder, side: size } of SIZES) {
      let total = 0;
      for (const [from, place] of Object.entries(HEADS))
        total += await writeReduced(
          page,
          path.join(PUBLIC, `${from}.webp`),
          path.join(OUT, folder, `${path.basename(from)}.webp`),
          frame,
          { ...place, size, quality: QUALITY },
        );
      console.log(`${String(size)} px : ${String(Math.round(total / 1024))} Ko en tout`);
    }
  } finally {
    await browser.close();
  }
})();
