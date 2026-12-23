type Raw = Record<string, unknown>;

const ADDED = ["type", "leader", "taming", "auto"];

function single(sorties: readonly Raw[], type: string): Raw | null {
  const found = sorties.filter((sortie) => sortie.type === type);
  if (found.length > 1) throw new Error("une seule sortie de chaque sorte avant la version 34");
  const [sortie] = found;
  if (sortie === undefined) return null;
  return Object.fromEntries(Object.entries(sortie).filter(([key]) => !ADDED.includes(key)));
}

export function withSingleSorties(save: Raw): Raw {
  const sorties = save.sorties as readonly Raw[];
  const taming = sorties.find((sortie) => sortie.taming !== undefined)?.taming ?? null;
  const former = Object.entries(save).flatMap(([key, value]): [string, unknown][] => {
    if (key === "sorties") return [["expedition", single(sorties, "expedition")]];
    if (key === "companion")
      return [
        [key, value],
        ["taming", taming],
      ];
    if (key === "escort")
      return [
        ["raid", single(sorties, "raid")],
        [key, value],
      ];
    return [[key, value]];
  });
  return Object.fromEntries([...former, ["hunt", single(sorties, "hunt")]]);
}

export function formerSave(text: string, version: number): string {
  return JSON.stringify({ ...withSingleSorties(JSON.parse(text) as Raw), version });
}
