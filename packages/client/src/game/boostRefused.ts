import type { BoostTarget } from "@o27/data";
import { useContext, useEffect, useState } from "react";
import { OrderRefusals } from "./orderRefusals";

export type BoostRefusal = "boost.refused" | "boost.refusedShort";

export const boostRefusal = (code: string | null): BoostRefusal =>
  code === "noBoost" ? "boost.refusedShort" : "boost.refused";

export function useBoostRefused(
  target: BoostTarget,
): readonly [BoostRefusal | null, (accepted: boolean) => void] {
  const listen = useContext(OrderRefusals);
  const [refused, setRefused] = useState<BoostRefusal | null>(null);
  useEffect(
    () =>
      listen("useBoost", (order, code) => {
        if (order.target === target) setRefused(boostRefusal(code));
      }),
    [listen, target],
  );
  return [
    refused,
    (accepted) => {
      setRefused(accepted ? null : boostRefusal(null));
    },
  ];
}
