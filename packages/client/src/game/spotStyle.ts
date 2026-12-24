import type { CSSProperties } from "react";

export function spotAt(x: number, y: number): CSSProperties {
  return { "--x": String(x), "--y": String(y) } as CSSProperties;
}
