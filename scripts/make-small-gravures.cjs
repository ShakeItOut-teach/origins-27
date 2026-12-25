const fs = require("node:fs");
const path = require("node:path");
const { kilobytes, writeReduced } = require("./reduire-image.cjs");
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

const frame = (image, reduce, { width, quality }) => {
  const [w, h] = [image.naturalWidth, image.naturalHeight];
  return reduce(image, [0, 0, w, h], { width, height: Math.round((h * width) / w), quality });
};

(async () => {
  const browser = await open(9362);
  try {
    const page = await browser.page({ width: 200, height: 200 });
    for (const job of JOBS) {
      const length = await writeReduced(
        page,
        path.join(PUBLIC, job.from),
        path.join(PUBLIC, job.to),
        frame,
        { width: job.width, quality: QUALITY },
      );
      console.log(`${job.to} : ${kilobytes(length)} Ko`);
    }
  } finally {
    await browser.close();
  }
})();
