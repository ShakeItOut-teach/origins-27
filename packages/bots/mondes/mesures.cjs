// Le seul accès au disque des mondes (ADR 0145) : chaque fichier `graine-N.test.ts` y laisse les
// mesures d'équilibre de son monde, puis `equilibre.test.ts` les lit pour en prendre la médiane.
// En CommonJS, comme les scripts du dépôt : les paquets n'ont pas les types de Node.
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

/** Un dossier neuf, à chaque course : on ne lit jamais les mesures d'une course d'avant. */
function freshMeasuresDir() {
  return mkdtempSync(join(tmpdir(), "o27-mondes-"));
}

function writeMeasuresText(dir, name, text) {
  writeFileSync(join(dir, name), text);
}

/** Le texte laissé sous ce nom ; `null` s'il n'y est pas. */
function readMeasuresText(dir, name) {
  try {
    return readFileSync(join(dir, name), "utf8");
  } catch {
    return null;
  }
}

/** Le dossier d'une course, retiré à la fin de la course (`course.ts`). */
function removeMeasuresDir(dir) {
  rmSync(dir, { recursive: true, force: true });
}

module.exports = { freshMeasuresDir, readMeasuresText, removeMeasuresDir, writeMeasuresText };
