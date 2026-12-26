export type QrGrid = readonly (readonly boolean[])[];
type Cells = (number | null)[][];

const BLOCKS: readonly { readonly check: number; readonly data: readonly number[] }[] = [
  { check: 17, data: [9] },
  { check: 28, data: [16] },
  { check: 22, data: [13, 13] },
  { check: 16, data: [9, 9, 9, 9] },
  { check: 22, data: [11, 11, 12, 12] },
  { check: 28, data: [15, 15, 15, 15] },
];
const BYTE_MODE = "0100";
const HEADER_BYTES = 2;
const FILLERS = [236, 17];
const FORMAT_POLY = 0x537;
const FORMAT_MASK = 0x5412;
const LEVEL_H = 2;
const FIELD = 285;

const EXP: number[] = [];
const LOG: number[] = [];
for (let power = 0, value = 1; power < 255; power++) {
  EXP[power] = value;
  LOG[value] = power;
  value = value & 128 ? (value << 1) ^ FIELD : value << 1;
}
const at = (row: readonly number[], index: number): number => row[index] ?? 0;
const times = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : at(EXP, (at(LOG, a) + at(LOG, b)) % 255);

function checkBytes(data: readonly number[], count: number): number[] {
  let divisor = [1];
  for (let power = 0; power < count; power++) {
    const root = at(EXP, power);
    const shifted = [...divisor, 0];
    divisor = shifted.map((value, index) => value ^ times(at(divisor, index - 1), root));
  }
  const rest = [...data, ...Array.from({ length: count }, () => 0)];
  data.forEach((_, index) => {
    const lead = at(rest, index);
    divisor.forEach((value, step) => {
      rest[index + step] = at(rest, index + step) ^ times(value, lead);
    });
  });
  return rest.slice(data.length);
}

const MASKS: readonly ((row: number, column: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
const bits = (value: number, length: number): number[] =>
  Array.from({ length }, (_, index) => (value >> (length - 1 - index)) & 1);

function stream(bytes: readonly number[], version: number): number[] {
  const plan = BLOCKS[version - 1];
  if (plan === undefined) throw new Error("QR code : version inconnue");
  const written = [
    ...Array.from(BYTE_MODE, Number),
    ...bits(bytes.length, 8),
    ...bytes.flatMap((byte) => bits(byte, 8)),
    0,
    0,
    0,
    0,
  ];
  const words = Array.from({ length: written.length / 8 }, (_, index) =>
    parseInt(written.slice(index * 8, index * 8 + 8).join(""), 2),
  );
  const room = sum(plan.data);
  for (let index = 0; words.length < room; index++) words.push(at(FILLERS, index % 2));
  let from = 0;
  const data = plan.data.map((length) => words.slice(from, (from += length)));
  const checks = data.map((block) => checkBytes(block, plan.check));
  const woven = (blocks: readonly (readonly number[])[], length: number): number[] =>
    Array.from({ length }, (_, index) =>
      blocks.flatMap((block) => (index < block.length ? [at(block, index)] : [])),
    ).flat();
  return [...woven(data, Math.max(...plan.data)), ...woven(checks, plan.check)].flatMap((word) =>
    bits(word, 8),
  );
}

function put(cells: Cells, row: number, column: number, value: number): void {
  const line = cells[row];
  if (line !== undefined && column >= 0 && column < line.length) line[column] = value;
}

function square(cells: Cells, row: number, column: number, half: number, light: number): void {
  for (let r = -half; r <= half; r++)
    for (let c = -half; c <= half; c++) {
      const ring = Math.max(Math.abs(r), Math.abs(c));
      put(cells, row + r, column + c, ring === light || ring === 4 ? 0 : 1);
    }
}

function frame(version: number): Cells {
  const side = 17 + 4 * version;
  const cells: Cells = Array.from({ length: side }, () =>
    Array.from({ length: side }, (): number | null => null),
  );
  square(cells, 3, 3, 4, 2);
  square(cells, 3, side - 4, 4, 2);
  square(cells, side - 4, 3, 4, 2);
  if (version > 1) square(cells, side - 7, side - 7, 2, 1);
  for (let index = 8; index < side - 8; index++) {
    put(cells, 6, index, (index + 1) % 2);
    put(cells, index, 6, (index + 1) % 2);
  }
  return cells;
}

function writeFormat(cells: Cells, mask: number): void {
  const side = cells.length;
  const level = ((LEVEL_H << 3) | mask) << 10;
  let rest = level;
  for (let bit = 14; bit >= 10; bit--) if ((rest >> bit) & 1) rest ^= FORMAT_POLY << (bit - 10);
  const format = (level | rest) ^ FORMAT_MASK;
  for (let index = 0; index < 15; index++) {
    const bit = (format >> index) & 1;
    put(cells, index < 6 ? index : index < 8 ? index + 1 : side - 15 + index, 8, bit);
    put(cells, 8, index < 8 ? side - 1 - index : index === 8 ? 7 : 14 - index, bit);
  }
  put(cells, side - 8, 8, 1);
}

function columnPairs(side: number): number[] {
  const pairs: number[] = [];
  for (let column = side - 1; column > 0; column -= 2) {
    if (column === 6) column--;
    pairs.push(column);
  }
  return pairs;
}

function fill(cells: Cells, flow: readonly number[], mask: number): void {
  const side = cells.length;
  const flip = MASKS[mask];
  let next = 0;
  columnPairs(side).forEach((column, turn) => {
    for (let step = 0; step < side; step++) {
      const row = turn % 2 === 0 ? side - 1 - step : step;
      for (const spot of [column, column - 1]) {
        if (cells[row]?.[spot] !== null) continue;
        put(cells, row, spot, at(flow, next++) ^ (flip?.(row, spot) === true ? 1 : 0));
      }
    }
  });
}

const LURES = ["10111010000", "00001011101"];

function lineFaults(line: readonly number[]): number {
  let faults = 0;
  let run = 1;
  for (let index = 1; index <= line.length; index++) {
    if (index < line.length && line[index] === line[index - 1]) run++;
    else {
      if (run > 4) faults += run - 2;
      run = 1;
    }
  }
  const text = line.join("");
  for (let index = 0; index <= text.length - 11; index++)
    if (LURES.includes(text.slice(index, index + 11))) faults += 40;
  return faults;
}

function faultsOf(rows: readonly (readonly number[])[]): number {
  const columns = rows.map((_, column) => rows.map((row) => at(row, column)));
  let faults = sum([...rows, ...columns].map(lineFaults));
  for (let r = 1; r < rows.length; r++)
    for (let c = 1; c < rows.length; c++) {
      const [above = [], row = []] = [rows[r - 1], rows[r]];
      const same = [above[c], row[c - 1], above[c - 1]].every((value) => value === row[c]);
      if (same) faults += 3;
    }
  const dark = (sum(rows.flat()) * 100) / (rows.length * rows.length);
  return faults + 10 * Math.floor(Math.abs(dark - 50) / 5);
}

export function qrGrid(text: string): QrGrid {
  const bytes = [...new TextEncoder().encode(text)];
  const version = BLOCKS.findIndex(({ data }) => sum(data) >= bytes.length + HEADER_BYTES) + 1;
  if (version === 0) throw new Error("QR code : texte trop long");
  const flow = stream(bytes, version);
  const tries = MASKS.map((_, mask) => {
    const cells = frame(version);
    writeFormat(cells, mask);
    fill(cells, flow, mask);
    const rows = cells.map((row) => row.map((value) => value ?? 0));
    return { rows, faults: faultsOf(rows) };
  });
  const best = tries.reduce((a, b) => (b.faults < a.faults ? b : a));
  return best.rows.map((row) => row.map((value) => value === 1));
}

export const QR_FACE = 9;

export function qrHole(grid: QrGrid, row: number, column: number): boolean {
  const start = Math.floor((grid.length - QR_FACE) / 2);
  const inside = (at: number): boolean => at >= start && at < start + QR_FACE;
  return inside(row) && inside(column);
}

export const DOT = 16;
export const MARGIN = 4;

export function drawQr(canvas: HTMLCanvasElement, grid: QrGrid): void {
  const pen = canvas.getContext("2d");
  if (pen === null) return;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = getComputedStyle(canvas).color;
  grid.forEach((row, r) => {
    row.forEach((dark, c) => {
      if (dark && !qrHole(grid, r, c))
        pen.fillRect((c + MARGIN) * DOT, (r + MARGIN) * DOT, DOT, DOT);
    });
  });
}
