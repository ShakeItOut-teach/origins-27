import type { FigureId } from "@o27/data";
import { useEffect, useState } from "react";

export function useMissingHead(): readonly [FigureId | null, (figure: FigureId | null) => void] {
  const [missing, setMissing] = useState<FigureId | null>(null);
  useEffect(() => {
    if (missing === null) return undefined;
    const again = (): void => {
      setMissing(null);
    };
    window.addEventListener("online", again);
    return () => {
      window.removeEventListener("online", again);
    };
  }, [missing]);
  return [missing, setMissing];
}
