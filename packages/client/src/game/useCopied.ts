import { useEffect, useState } from "react";

const COPIED_MS = 2500;

type Copy = "none" | "copied" | "refused";

export function useCopied(): readonly [Copy, (copy: Copy) => void] {
  const [copy, setCopy] = useState<Copy>("none");
  useEffect(() => {
    if (copy !== "copied") return undefined;
    const timer = setTimeout(setCopy, COPIED_MS, "none");
    return () => {
      clearTimeout(timer);
    };
  }, [copy]);
  return [copy, setCopy];
}
