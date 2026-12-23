import { useState } from "react";

export function keptOpen<T>(open: T | null, shown: boolean): T | null {
  return shown ? open : null;
}

export function useKeptOpen<T>(shown: boolean): readonly [T | null, (open: T | null) => void] {
  const [open, setOpen] = useState<T | null>(null);
  const kept = keptOpen(open, shown);
  if (kept !== open) setOpen(kept);
  return [kept, setOpen];
}
