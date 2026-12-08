/**
 * La dernière troupe envoyée (QV-07, ADR 0082) : contre chaque sorte de cible, le groupe parti
 * la dernière fois est proposé de nouveau, déjà réglé, tant que ses cellules sont là. Gardé sur
 * l'appareil seulement : c'est une commodité, pas une règle du jeu.
 */
import { partyOf } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";

export const PARTY_MEMORY_KEY = "o27.troupe-retenue.v1";

/** Les sortes de cibles : une proie de la goutte ou de l'océan, un rival, le Léviathan. */
export const PARTY_TARGETS = ["prey", "rival", "leviathan"] as const;
export type PartyTarget = (typeof PARTY_TARGETS)[number];

/** La sorte d'une proie : l'animal d'un événement (« e: ») est le Léviathan. */
export function preyTarget(preyId: string): PartyTarget {
  return preyId.startsWith("e:") ? "leviathan" : "prey";
}

type Party = Record<TroopId, number>;
type Shelf = Pick<Storage, "getItem" | "setItem">;
type Memory = Partial<Record<PartyTarget, Party>>;

/** Le stockage de l'appareil ; `null` s'il est refusé ou absent : rien n'est alors retenu. */
export function deviceShelf(): Shelf | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Un groupe lisible : un nombre entier positif ou nul pour chaque sorte de cellule. */
function asParty(value: unknown): Party | null {
  if (typeof value !== "object" || value === null) return null;
  const party = partyOf();
  for (const id of TROOP_IDS) {
    const count = (value as Record<string, unknown>)[id] ?? 0;
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return null;
    party[id] = count;
  }
  return party;
}

function readAll(shelf: Shelf | null): Memory {
  if (shelf === null) return {};
  try {
    const raw: unknown = JSON.parse(shelf.getItem(PARTY_MEMORY_KEY) ?? "{}");
    if (typeof raw !== "object" || raw === null) return {};
    const memory: Memory = {};
    for (const target of PARTY_TARGETS) {
      const party = asParty((raw as Record<string, unknown>)[target]);
      if (party !== null) memory[target] = party;
    }
    return memory;
  } catch {
    // Une sauvegarde abîmée ne bloque rien : on repart de « tout le monde part ».
    return {};
  }
}

/** Le dernier groupe envoyé contre cette sorte de cible, s'il y en a un de lisible. */
export function readPartyMemory(shelf: Shelf | null, target: PartyTarget): Party | null {
  return readAll(shelf)[target] ?? null;
}

/** Retient le groupe qui vient de partir ; faux si l'appareil refuse d'écrire. */
export function savePartyMemory(shelf: Shelf | null, target: PartyTarget, party: Party): boolean {
  if (shelf === null) return false;
  try {
    shelf.setItem(PARTY_MEMORY_KEY, JSON.stringify({ ...readAll(shelf), [target]: party }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Après un envoi : la sorte de cible sous laquelle retenir le groupe (`null` : rien à retenir),
 * et si le geste `troopKept` compte. Un envoi refusé ne retient rien et ne compte rien.
 */
export function afterSend(
  accepted: boolean,
  memory: PartyTarget | undefined,
  remembered: boolean,
): { readonly keep: PartyTarget | null; readonly counted: boolean } {
  const keep = accepted && memory !== undefined ? memory : null;
  return { keep, counted: keep !== null && remembered };
}

/**
 * Ce qu'on garde à la maison pour reproposer le dernier groupe : le reste des cellules. Si plus
 * aucune de ses cellules n'est là, rien n'est proposé (`null`) et tout le monde part.
 */
export function keptFor(troops: Readonly<Party>, remembered: Party | null): Party | null {
  if (remembered === null) return null;
  const kept = partyOf();
  let going = 0;
  for (const id of TROOP_IDS) {
    const sent = Math.min(troops[id], remembered[id]);
    kept[id] = troops[id] - sent;
    going += sent;
  }
  return going > 0 ? kept : null;
}
