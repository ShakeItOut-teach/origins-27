import { describe, expect, it } from "vitest";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const source = disk.readFileSync(new URL("./NameBubble.tsx", import.meta.url), "utf8");

describe("le nom d'une icône à l'appui long (ADR 0089)", () => {
  it("passe par le même appui long que la lame (pressHold), sans minuterie à lui", () => {
    expect(source).toContain("pressHold(");
    expect(source).not.toContain("NAME_PRESS_MS");
    expect(source).toContain(".swallow()");
  });
});
