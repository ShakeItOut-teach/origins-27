import type { DonationLot } from "@o27/core";
import type { AllianceTechId } from "@o27/data";
import { useEffect, useState } from "react";
import { tokenMs } from "./tokens";

export interface Gift extends DonationLot {
  readonly count: number;
}

export interface Given extends Gift {
  readonly key: number;
  readonly tech: AllianceTechId;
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
    const timer = setTimeout(setFresh, tokenMs("--dur-read"), false);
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
