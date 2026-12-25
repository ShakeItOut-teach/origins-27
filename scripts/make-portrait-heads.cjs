const fs = require("node:fs");
const path = require("node:path");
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

const draw = (dataUrl, { x, y, part, flip }, size) => `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify(dataUrl)};
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const crop = document.createElement("canvas");
  let side = Math.round(W * ${String(part)});
  crop.width = side; crop.height = side;
  const cg = crop.getContext("2d");
  if (${String(flip)}) { cg.translate(side, 0); cg.scale(-1, 1); }
  cg.drawImage(img, side / 2 - W * ${String(x)}, side / 2 - H * ${String(y)});
  let source = crop;
  while (side / 2 >= ${String(size)}) {
    const half = document.createElement("canvas");
    half.width = Math.ceil(side / 2); half.height = half.width;
    const hg = half.getContext("2d");
    hg.imageSmoothingQuality = "high";
    hg.drawImage(source, 0, 0, side, side, 0, 0, half.width, half.width);
    source = half; side = half.width;
  }
  const out = document.createElement("canvas");
  out.width = ${String(size)}; out.height = ${String(size)};
  const og = out.getContext("2d");
  og.imageSmoothingQuality = "high";
  og.drawImage(source, 0, 0, side, side, 0, 0, ${String(size)}, ${String(size)});
  return out.toDataURL("image/webp", ${String(QUALITY)});
})()`;

(async () => {
  const browser = await open(9363);
  try {
    const page = await browser.page({ width: 200, height: 200 });
    for (const { folder, side } of SIZES) {
      const to = path.join(OUT, folder);
      fs.mkdirSync(to, { recursive: true });
      let total = 0;
      for (const [from, frame] of Object.entries(HEADS)) {
        const bytes = fs.readFileSync(path.join(PUBLIC, `${from}.webp`));
        const made = await page.evaluate(
          draw(`data:image/webp;base64,${bytes.toString("base64")}`, frame, side),
        );
        const webp = Buffer.from(made.replace(/^data:image\/webp;base64,/, ""), "base64");
        fs.writeFileSync(path.join(to, `${path.basename(from)}.webp`), webp);
        total += webp.length;
      }
      console.log(`${String(side)} px : ${String(Math.round(total / 1024))} Ko en tout`);
    }
  } finally {
    await browser.close();
  }
})();
