/** Un dossier neuf, à chaque course de `pnpm test:mondes`. */
export function freshMeasuresDir(): string;
export function writeMeasuresText(dir: string, name: string, text: string): void;
/** Le texte laissé sous ce nom ; `null` s'il n'y est pas. */
export function readMeasuresText(dir: string, name: string): string | null;
/** Le dossier de la course, retiré une fois les médianes prises. */
export function removeMeasuresDir(dir: string): void;
