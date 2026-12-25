export interface Closest {
  closest(selector: string): { getAttribute(name: string): string | null } | null;
}

export function hasClosest(target: unknown): target is Closest {
  return (
    typeof target === "object" &&
    target !== null &&
    "closest" in target &&
    typeof target.closest === "function"
  );
}
