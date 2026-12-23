import type { Cue } from "./soundCues";

const listeners = new Set<(cue: Cue) => void>();

export function askCue(cue: Cue): void {
  for (const listener of listeners) listener(cue);
}

export function onCueAsked(listener: (cue: Cue) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
