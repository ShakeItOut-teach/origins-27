const fs = require("node:fs");
const path = require("node:path");

const reduce = (image, area, to) => {
  const { width, height, x = 0, y = 0, w = width, h = height, mirror = false, quality } = to;
  let source = image;
  let [sx, sy, sw, sh] = area;
  while (sw / 2 >= w) {
    const half = document.createElement("canvas");
    half.width = Math.ceil(sw / 2);
    half.height = Math.ceil(sh / 2);
    const drawn = half.getContext("2d");
    drawn.imageSmoothingQuality = "high";
    drawn.drawImage(source, sx, sy, sw, sh, 0, 0, half.width, half.height);
    source = half;
    [sx, sy, sw, sh] = [0, 0, half.width, half.height];
  }
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const last = out.getContext("2d");
  last.imageSmoothingQuality = "high";
  if (mirror) {
    last.translate(width, 0);
    last.scale(-1, 1);
  }
  last.drawImage(source, sx, sy, sw, sh, x, y, w, h);
  return out.toDataURL("image/webp", quality);
};

async function writeReduced(page, from, to, frame, settings) {
  const bytes = fs.readFileSync(from);
  const made = await page.evaluate(`(async () => {
    const image = new Image();
    image.src = "data:image/webp;base64,${bytes.toString("base64")}";
    await image.decode();
    const reduce = ${reduce.toString()};
    return (${frame.toString()})(image, reduce, ${JSON.stringify(settings)});
  })()`);
  const webp = Buffer.from(made.replace(/^data:image\/webp;base64,/, ""), "base64");
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, webp);
  return webp.length;
}

const kilobytes = (length) => String(Math.round(length / 102.4) / 10);

module.exports = { kilobytes, writeReduced };
