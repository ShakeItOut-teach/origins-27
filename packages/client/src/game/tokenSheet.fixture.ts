const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");

export function readSheet(path: string): string {
  return disk.readFileSync(new URL(path, import.meta.url), "utf8");
}

export function sheetPaths(): string[] {
  return disk
    .readdirSync(new URL("../", import.meta.url), { recursive: true })
    .filter((path) => path.endsWith(".css"))
    .map((path) => `../${path}`);
}

export function readTokens(): {
  readonly value: (name: string) => string;
  readonly seconds: (name: string) => number;
} {
  const css = readSheet("../theme/tokens.css");
  const value = (name: string): string => {
    const text = new RegExp(`\\s${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? "";
    const other = /^var\((--[\w-]+)\)$/.exec(text)?.[1];
    return other === undefined ? text : value(other);
  };
  return { value, seconds: (name) => Number.parseFloat(value(name)) };
}

export function ruleOf(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\}|\\*\\/)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}
