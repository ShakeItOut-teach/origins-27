const { mesurer } = require("../mesures.cjs");
const css = require("./css.cjs");
const sql = require("./sql.cjs");
const { EXTENSIONS_DU_CODE } = require("./depot.cjs");

const RULE = "C-04/commentaire";
const FOLDERS = /^(packages|scripts|supabase)\//;
const TYPESCRIPT = /\.[cm]?tsx?$/;
const DIRECTIVES = [/^\/\/\/\s*<reference\s+(types|path|lib)=(["'])[^"'\s]+\2\s*\/>\s*$/];

const isCode = (path) => FOLDERS.test(path) && EXTENSIONS_DU_CODE.test(path);

const isDirective = (path, text) =>
  TYPESCRIPT.test(path) && DIRECTIVES.some((pattern) => pattern.test(text));

function rangesOf(path, text) {
  if (path.endsWith(".css")) return css.commentRanges(text);
  if (path.endsWith(".sql")) return sql.commentRanges(text);
  return mesurer(path, text).commentaires;
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) if (text[i] === "\n") starts.push(i + 1);
  return starts;
}

function lineAt(starts, position) {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (starts[middle] <= position) low = middle;
    else high = middle - 1;
  }
  return low + 1;
}

function commentedLines(path, text) {
  const starts = lineStarts(text);
  const lines = new Set();
  for (const { start, end } of rangesOf(path, text)) {
    if (isDirective(path, text.slice(start, end))) continue;
    const last = lineAt(starts, Math.max(start, end - 1));
    for (let n = lineAt(starts, start); n <= last; n += 1) lines.add(n);
  }
  return [...lines].sort((a, b) => a - b);
}

function firstAdded(path, text, lines, before) {
  if (before === null) return lines[0];
  const rows = (source) => source.split("\n").map((row) => row.trim());
  const remaining = new Map();
  const old = rows(before);
  for (const n of commentedLines(path, before)) {
    remaining.set(old[n - 1], (remaining.get(old[n - 1]) ?? 0) + 1);
  }
  const current = rows(text);
  for (const n of lines) {
    const left = remaining.get(current[n - 1]) ?? 0;
    if (left === 0) return n;
    remaining.set(current[n - 1], left - 1);
  }
  return lines[0];
}

const plural = (n, word) => (n > 1 ? `${word}s` : word);

function describe(lines) {
  const shown = lines.slice(0, 8).map(String).join(", ");
  const more = lines.length > 8 ? "…" : "";
  const n = lines.length;
  return `${String(n)} ${plural(n, "ligne")} de commentaire (${plural(n, "ligne")} ${shown}${more}) : le code ne porte aucun commentaire, le pourquoi va dans un ADR ou une spécification`;
}

function commentaires(files, readBefore = () => null) {
  return files
    .filter((file) => isCode(file.chemin))
    .flatMap(({ chemin: path, texte: text }) => {
      const lines = commentedLines(path, text);
      if (lines.length === 0) return [];
      const line = firstAdded(path, text, lines, readBefore(path));
      const where = { regle: RULE, fichier: path, ligne: line, poids: lines.length };
      return [{ ...where, message: describe(lines) }];
    });
}

module.exports = { commentaires };
