import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { DescentRefused } from "./move";
import type { ListenRefusals } from "./orderQueue";
import { useAnnounce } from "./screenBusy";

export function useDescentRefused(
  onRefused: ListenRefusals,
  seen: { readonly now: number; readonly hidden: boolean },
  show: (refused: DescentRefused) => void,
): () => void {
  const [refused, setRefused] = useState<DescentRefused | null>(null);
  const asked = useRef(seen.now);
  const [phase, setPhase] = useAnnounce("idle", seen.hidden);
  const hear = useEffectEvent((code: string | null) => {
    setRefused({ code, at: asked.current });
    setPhase("due");
  });
  const tell = useEffectEvent(() => {
    setPhase("idle");
    if (refused !== null) show(refused);
  });
  useEffect(
    () =>
      onRefused("descend", (_order, code) => {
        hear(code);
      }),
    [onRefused],
  );
  useEffect(() => {
    if (phase === "shown") tell();
  }, [phase]);
  return () => {
    asked.current = seen.now;
    setPhase("idle");
  };
}
