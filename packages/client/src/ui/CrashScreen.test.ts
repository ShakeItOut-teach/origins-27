import type * as React from "react";
import type { ReactElement } from "react";
import { expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { declared } from "../game/sheetRules";
import { CrashScreen } from "./CrashScreen";
import { walk } from "./heldHooks.fixture";

const { readFileSync } = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/browserBar", () => ({ useBrowserBar: () => undefined }));

it.each([
  ["crowded", 0],
  ["silent", 0],
  ["crash", 1],
  ["outdated", 1],
  ["late", 1],
] as const)(
  "l'attente ne prend pas le focus, la panne et le site trop ancien le prennent : « %s »",
  (reason, times) => {
    const focus = vi.fn();
    mountLive(CrashScreen, { lang: "fr", reason }, (tree) => {
      for (const { props } of walk(tree) as ReactElement<{ ref?: { current: unknown } }>[])
        if (props.ref !== undefined) props.ref.current = { focus };
    });
    expect(focus).toHaveBeenCalledTimes(times);
  },
);

it("l'écran défile quand la fenêtre est trop basse, sans perdre son titre", () => {
  const css = readFileSync(new URL("./CrashScreen.css", import.meta.url), "utf8");
  expect(declared(css, ".crash", "overflow-y")).toBe("auto");
  expect(declared(css, ".crash", "justify-content")).toBe("safe center");
});
