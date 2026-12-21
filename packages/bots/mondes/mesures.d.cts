/** Un dossier neuf, à chaque course de `pnpm test:mondes`. */
export function freshMeasuresDir(): string;
/** Le dossier d'une course, retiré à la fin de la course. */
export function removeMeasuresDir(dir: string): void;
export function writeMeasuresText(dir: string, name: string, text: string): void;
/** Le texte laissé sous ce nom ; `null` s'il n'y est pas. */
export function readMeasuresText(dir: string, name: string): string | null;
