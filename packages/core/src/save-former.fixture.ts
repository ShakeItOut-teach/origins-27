type Raw = Record<string, unknown>;

const ADDED = ["type", "leader", "auto"];

function single(sorties: readonly Raw[], type: string): Raw | null {
  const found = sorties.filter((sortie) => sortie.type === type);
  if (found.length > 1) throw new Error("une seule sortie de chaque sorte avant la version 34");
  const [sortie] = found;
  if (sortie === undefined) return null;
  return Object.fromEntries(Object.entries(sortie).filter(([key]) => !ADDED.includes(key)));
}

export function withSingleSorties(save: Raw): Raw {
  const sorties = save.sorties as readonly Raw[];
  const former = Object.entries(save).flatMap(([key, value]): [string, unknown][] => {
    if (key === "sorties") return [["expedition", single(sorties, "expedition")]];
    if (key === "evolutions")
      return [
        ["companion", null],
        ["taming", null],
        [key, value],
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
  return JSON.stringify({ ...withSingleSorties(JSON.parse(text) as Raw), version }).replaceAll(
    '"experience":0',
    '"absorbed":0',
  );
}

const COMMON_LEVEL_STRENGTH = 6;

export function withoutCounter(former: string): string {
  return former.replace(/"sinceGuaranteed":\d+,/, "");
}

export function withExperience(former: string): string {
  return former.replace(
    /"level":(\d+),"stars":(\d+),"absorbed":(\d+)/g,
    (_match, level: string, stars: string, absorbed: string) => {
      const grown = Number(level) + Math.ceil(Number(absorbed) / COMMON_LEVEL_STRENGTH);
      return `"level":${String(grown)},"stars":${stars},"experience":0`;
    },
  );
}

export function withCooperation(former: string): string {
  return former.replace(/("sharedUpkeep":\d+)\}/, '$1,"donations":0,"helping":0}');
}

export function renumbered(former: string, version: number): string {
  return withCooperation(former).replace(`"version":${String(version)}`, '"version":41');
}
