import { SAVE_VERSION } from "./save-version";
import { createPlayer } from "./player";
import type { PlayerState } from "./types";
import { levelCost } from "./stats";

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

interface Stock extends Raw {
  readonly mutations?: PlayerState["mutations"];
  readonly organelles: Readonly<Record<string, number>>;
  readonly resources: Readonly<Record<string, number>>;
}

function refunded<T extends Stock>(stock: T, back: { sugar: number; bricks: number }): T {
  const { sugar = 0, bricks = 0 } = stock.resources;
  return {
    ...stock,
    organelles: { ...stock.organelles, junctions: 0 },
    resources: { ...stock.resources, sugar: sugar + back.sugar, bricks: bricks + back.bricks },
  };
}

function withoutJunctions(former: string): string {
  const save = JSON.parse(former) as Stock & { readonly presence?: Stock | null };
  const { junctions = 0 } = save.organelles;
  if (junctions === 0) return former;
  if (junctions !== 1) throw new Error("les exemples figés ont les Jonctions au niveau 1");
  const { presence, mutations = [] } = save;
  const back = levelCost({ ...createPlayer(1, 0, 0), mutations }, "junctions", 1);
  const kept = refunded(save, back);
  return JSON.stringify(presence ? { ...kept, presence: refunded(presence, back) } : kept);
}

const HOUR = 3_600_000;

function withFirstRaid(former: string): string {
  const save = JSON.parse(former) as Raw & {
    readonly sorties?: readonly Raw[];
    readonly reports?: readonly Raw[];
    readonly tutorialRewards?: readonly string[];
  };
  const raids = [
    ...(save.sorties ?? []).map(({ type }) => type),
    ...(save.reports ?? []).map(({ kind }) => kind),
  ];
  const done =
    Boolean(save.raid) ||
    raids.includes("raid") ||
    save.beatenRivals !== undefined ||
    save.tutorialRewards?.includes("Attack") === true;
  if (!done) return former;
  const after = save.tutorialRewards === undefined ? "chests" : "tutorialRewards";
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(save).flatMap(([key, value]) =>
        key === after
          ? [
              [key, value],
              ["firstRaidDone", true],
            ]
          : [[key, value]],
      ),
    ),
  );
}

export function inThisVersion(former: string): string {
  return withoutJunctions(
    withFirstRaid(former).replace(/("sharedUpkeep":\d+)\}/, '$1,"donations":0,"helping":0}'),
  )
    .replace(/("junctions":\d+)\}/g, '$1,"spliceosome":0}')
    .replace(
      /"boosts":(\d+),"drills"/,
      (_, kept: string) => `"boostMs":${String(Number(kept) * HOUR)},"drills"`,
    );
}

export function renumbered(former: string, version: number): string {
  return inThisVersion(former).replace(
    `"version":${String(version)}`,
    `"version":${String(SAVE_VERSION)}`,
  );
}
