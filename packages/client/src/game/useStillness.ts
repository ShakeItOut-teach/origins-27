import { useSyncExternalStore } from "react";
import { onReducedMotionChange, reducedMotion } from "./motion";

export const useStillness = (): boolean =>
  useSyncExternalStore(onReducedMotionChange, reducedMotion, () => false);
