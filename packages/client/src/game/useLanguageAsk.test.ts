import type * as React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { useLanguageAsk } from "./useLanguageAsk";

const language = vi.hoisted(() => ({
  ask: () => null,
  subscribe: () => () => undefined,
  again: vi.fn(),
  forget: vi.fn(),
}));

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks } = await import("./liveHooks.fixture");
  return { ...real, ...liveHooks({ ...real }), useContext: () => language };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("à l'écran, le retour du réseau relance la demande ; quitté, il l'oublie et n'écoute plus", () => {
  const page = new EventTarget();
  vi.stubGlobal("window", page);
  const row = mountLive(() => useLanguageAsk(), null);
  page.dispatchEvent(new Event("online"));
  expect(language.again).toHaveBeenCalledTimes(1);
  expect(language.forget).not.toHaveBeenCalled();
  row.unmount();
  expect(language.forget).toHaveBeenCalledTimes(1);
  page.dispatchEvent(new Event("online"));
  expect(language.again).toHaveBeenCalledTimes(1);
});
