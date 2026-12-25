import type { DonationLot } from "@o27/core";
import type { AllianceTechId, ResourceId } from "@o27/data";
import { useEffect, useState } from "react";

export const GIVEN_MS = 1100;

export interface Gift extends DonationLot {
  readonly count: number;
}

export interface Given extends Gift {
  readonly key: number;
  readonly tech: AllianceTechId;
  readonly paid: Readonly<Record<ResourceId, number>>;
}

export function useGiven(): {
  readonly given: Given | null;
  readonly fresh: boolean;
  readonly show: (given: Omit<Given, "key">) => void;
} {
  const [given, setGiven] = useState<Given | null>(null);
  const [fresh, setFresh] = useState(false);
  const key = given?.key;
  useEffect(() => {
    if (key === undefined) return;
    const timer = setTimeout(setFresh, GIVEN_MS, false);
    return () => {
      clearTimeout(timer);
    };
  }, [key]);
  return {
    given,
    fresh,
    show: (next) => {
      setGiven((last) => ({ ...next, key: (last?.key ?? 0) + 1 }));
      setFresh(true);
    },
  };
}
