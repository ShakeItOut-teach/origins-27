import { BALANCE } from "@o27/data";
import type { Alliance } from "./types";

const SINCE = 40;

export function writeDonationCredits({ donationCredits }: Alliance): {
  readonly donationCredits?: number;
} {
  return donationCredits === 0 ? {} : { donationCredits };
}

export function readDonationCredits(value: unknown, donations: number, version: number): number {
  if (version < SINCE) return donations * BALANCE.alliance.donation.points;
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError("sauvegarde invalide : crédits des dons du jour");
  }
  return value;
}
