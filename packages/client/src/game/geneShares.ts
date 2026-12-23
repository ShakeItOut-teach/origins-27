import { useEffect, useState } from "react";
import type { MutationShares } from "./mutationShares";

export interface ShareSource {
  readonly mutationShares: () => Promise<MutationShares>;
}

const NONE: MutationShares = {};

export function useShares(source: ShareSource | null, wanted: boolean): MutationShares {
  const [shares, setShares] = useState<MutationShares>({});
  useEffect(() => {
    if (!wanted) return;
    let open = true;
    void source?.mutationShares().then((read) => {
      if (open) setShares(read);
    });
    return () => {
      open = false;
    };
  }, [source, wanted]);
  return wanted ? shares : NONE;
}
