import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const EMPTY_MS = 250;

export function Voice({ children }: { readonly children: ReactNode }) {
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    const timer = setTimeout(setHeard, EMPTY_MS, true);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    <div className="voice-only" role="status">
      {heard && children}
    </div>
  );
}
