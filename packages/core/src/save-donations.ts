import { BALANCE } from "@o27/data";
import type { Alliance } from "./types";

const SINCE = 40;

type Donations = Pick<Alliance, "donations" | "donationCredits">;

export function writeDonations({ donations, donationCredits }: Donations): Partial<Donations> {
  return donationCredits === 0 ? { donations } : { donations, donationCredits };
}

function readCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError("sauvegarde invalide : dons du jour");
  }
  return value;
}

export function readDonations(raw: Readonly<Record<string, unknown>>, version: number): Donations {
  const donations = readCount(raw.donations);
  const { donationCredits: earned = 0 } = raw;
  const donationCredits =
    version < SINCE ? donations * BALANCE.alliance.donation.points : readCount(earned);
  return { donations, donationCredits };
}
