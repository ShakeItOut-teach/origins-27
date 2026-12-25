import { vi } from "vitest";

export function networkLine(): { readonly heard: () => number; readonly back: () => void } {
  const listeners = new Set<() => void>();
  vi.stubGlobal("window", {
    addEventListener: (type: string, tell: () => void) => {
      if (type === "online") listeners.add(tell);
    },
    removeEventListener: (type: string, tell: () => void) => {
      if (type === "online") listeners.delete(tell);
    },
  });
  return {
    heard: () => listeners.size,
    back: () => {
      for (const tell of [...listeners]) tell();
    },
  };
}
