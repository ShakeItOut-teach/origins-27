import type { HeroRarity } from "@o27/data";
import type { PartyInks } from "../cell/partyStage";
import { tokenValue } from "./tokens";

const HEX = /#[\da-f]{3,8}\b/gi;

export function tonesOf(rarity: HeroRarity, read: (name: string) => string): string[] {
  const main = read(`--rarity-${rarity}`).trim();
  if (rarity === "mythic") {
    const stops = (main.includes("#") ? main : read("--signature")).match(HEX);
    return stops === null ? [read("--bone").trim()] : [...stops];
  }
  return rarity === "legendary" ? [main, read("--text").trim()] : [main];
}

export function partyInks(
  rarity: HeroRarity,
  read: (name: string) => string = tokenValue,
): PartyInks {
  return {
    bone: read("--bone").trim(),
    ink: read("--on-light").trim(),
    tones: tonesOf(rarity, read),
  };
}
