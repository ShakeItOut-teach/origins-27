import { ALLIANCE_TECH_IDS, BALANCE } from "@o27/data";
import { JOINED_TECHS } from "./banners";
import { isCount, readCounts } from "./save-guards";
import type { Alliance } from "./types";

const SINCE = 40;
const COOPERATION_SINCE = 41;

type Research = Pick<Alliance, "tech" | "recommended">;

export function readResearch(raw: Readonly<Record<string, unknown>>, version: number): Research {
  const former = version < COOPERATION_SINCE;
  const recommended = ALLIANCE_TECH_IDS.find((id) => id === raw.recommended) ?? null;
  if (raw.recommended !== null && recommended === null) {
    throw new TypeError("sauvegarde invalide : recherche conseillée");
  }
  const [next = null] = former ? JOINED_TECHS : [];
  return {
    tech: readCounts(ALLIANCE_TECH_IDS, raw.tech, former ? JOINED_TECHS : []),
    recommended: recommended ?? next,
  };
}

type Donations = Pick<Alliance, "donations" | "donationCredits">;

export function writeDonations({ donations, donationCredits }: Donations): Partial<Donations> {
  return donationCredits === 0 ? { donations } : { donations, donationCredits };
}

function readCount(value: unknown): number {
  if (!isCount(value)) throw new TypeError("sauvegarde invalide : dons du jour");
  return value;
}

export function readDonations(raw: Readonly<Record<string, unknown>>, version: number): Donations {
  const donations = readCount(raw.donations);
  const { donationCredits: earned = 0 } = raw;
  const donationCredits =
    version < SINCE ? donations * BALANCE.alliance.donation.points : readCount(earned);
  return { donations, donationCredits };
}
