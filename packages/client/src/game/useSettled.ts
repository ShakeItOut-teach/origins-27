import { useCallback, useEffect, useRef } from "react";
import { tokenMs } from "./tokens";

export function useSettled(moment: string): () => boolean {
  const since = useRef(Number.POSITIVE_INFINITY);
  useEffect(() => {
    since.current = performance.now();
  }, [moment]);
  return useCallback(() => performance.now() - since.current >= tokenMs("--dur-appear"), []);
}
