/**
 * La part des espèces par mutation (QV-18), vue du client : ce que rend `/mutations`, relu avant
 * d'être montré. Le serveur ne rend aucune part sous 20 joueurs ayant choisi : l'écran n'a alors
 * rien à dire.
 */
import { MUTATION_IDS } from "@o27/data";
import type { MutationId } from "@o27/data";
import { isRecord } from "./read";
import { translate } from "./text";
import type { Lang } from "./text";

export type MutationShares = Readonly<Partial<Record<MutationId, number>>>;

const isPercent = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100;

/** Les parts lues ; une réponse d'une autre forme, ou d'un serveur d'avant, n'en donne aucune. */
export function readShares(payload: unknown): MutationShares {
  if (!isRecord(payload) || !isRecord(payload.shares)) return {};
  const shares: Partial<Record<MutationId, number>> = {};
  for (const id of MUTATION_IDS) {
    const value = payload.shares[id];
    if (isPercent(value)) shares[id] = value;
  }
  return shares;
}

/** Demande les parts ; aucune si le serveur ne répond pas (le choix reste possible sans elles). */
export async function fetchShares(
  call: (path: string, body: unknown) => Promise<Response>,
): Promise<MutationShares> {
  try {
    const response = await call("mutations", {});
    return response.ok ? readShares(await response.json()) : {};
  } catch {
    return {};
  }
}

/** La phrase sous une mutation : « 38 % des espèces l'ont choisie cette saison ». */
export function shareText(percent: number, lang: Lang): string {
  return translate(lang, "mutation.share").replace("{n}", String(percent));
}
