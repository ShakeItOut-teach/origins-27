const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

export function readSheet(path: string): string {
  return disk.readFileSync(new URL(path, import.meta.url), "utf8");
}

export function readTokens(): {
  readonly value: (name: string) => string;
  readonly seconds: (name: string) => number;
} {
  const css = readSheet("../theme/tokens.css");
  const value = (name: string): string =>
    new RegExp(`\\s${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? "";
  return { value, seconds: (name) => Number.parseFloat(value(name)) };
}
