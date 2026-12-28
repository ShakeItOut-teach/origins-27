import { expect } from "vitest";

const file = (expect.getState().testPath ?? "").replaceAll("\\", "/");

if (file.includes("/packages/client/")) {
  const [{ speak }, fr, en] = await Promise.all([
    import("./game/spoken"),
    import("@o27/data/texts-fr"),
    import("@o27/data/texts-en"),
  ]);
  speak("fr", fr);
  speak("en", en);
}
