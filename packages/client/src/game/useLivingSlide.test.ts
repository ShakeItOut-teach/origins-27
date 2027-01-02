import type { RefObject } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { useLivingSlide } from "./useLivingSlide";
import { forgetHooks, playEffects, renderHeld } from "../ui/heldHooks.fixture";

const fake = vi.hoisted(() => ({
  isStill: false,
  set: vi.fn(),
  stop: vi.fn(),
  start: vi.fn(),
}));
vi.mock("react", async (load) => {
  const { heldHooks } = await import("../ui/heldHooks.fixture");
  return { ...(await load<object>()), ...heldHooks };
});
vi.mock("./useStillness", () => ({ useStillness: () => fake.isStill }));
vi.mock("./livingSlide", () => ({
  startLiving: fake.start.mockImplementation(() => ({ set: fake.set, stop: fake.stop })),
}));

const plate = { current: {} } as RefObject<HTMLElement>;
const show = (on: boolean, seats: string): void => {
  renderHeld(() => {
    useLivingSlide(plate, on, seats);
  }, {});
  playEffects();
};
const settle = async (): Promise<void> => {
  await vi.dynamicImportSettled();
};

beforeEach(() => {
  forgetHooks();
  vi.clearAllMocks();
  fake.isStill = false;
});

it("sans bâtiment construit, rien ne se charge ; au premier, la plaque vit", async () => {
  show(true, "");
  await settle();
  expect(fake.start).not.toHaveBeenCalled();
  show(true, "mitochondrion:");
  await settle();
  expect(fake.start).toHaveBeenCalledExactlyOnceWith(plate.current);
  expect(fake.set).toHaveBeenLastCalledWith(true);
  show(false, "mitochondrion:");
  expect(fake.set).toHaveBeenLastCalledWith(false);
});

it("« réduire les animations » : rien ne se charge, et ce qui vivait s'arrête", async () => {
  fake.isStill = true;
  show(true, "cilia:");
  await settle();
  expect(fake.start).not.toHaveBeenCalled();
  fake.isStill = false;
  show(true, "cilia:");
  await settle();
  expect(fake.start).toHaveBeenCalledOnce();
  fake.isStill = true;
  show(true, "cilia:");
  expect(fake.stop).toHaveBeenCalledOnce();
});

it("la plaque partie pendant le chargement : rien ne démarre", async () => {
  show(true, "wall:");
  forgetHooks();
  await settle();
  expect(fake.start).not.toHaveBeenCalled();
});
