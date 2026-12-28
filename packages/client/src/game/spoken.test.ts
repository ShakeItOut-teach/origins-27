import * as en from "@o27/data/texts-en";
import { describe, expect, it, vi } from "vitest";

async function silent() {
  vi.resetModules();
  const { speak } = await import("./spoken");
  const { translate } = await import("./text");
  const { quoteOf } = await import("./chat");
  return { speak, translate, quoteOf };
}

describe("les textes, tant qu'une langue n'est pas là", () => {
  it("l'écran de panne du démarrage parle déjà les deux langues", async () => {
    const { translate } = await silent();
    for (const key of ["silent.title", "silent.text", "action.reload"] as const) {
      expect(translate("fr", key).length).toBeGreaterThan(5);
      expect(translate("en", key)).not.toBe(translate("fr", key));
    }
  });

  it("un texte absent est une erreur, jamais une clé affichée ni un vide", async () => {
    const { translate } = await silent();
    expect(() => translate("fr", "account.title")).toThrow("langue_absente");
  });

  it("une citation écrite dans l'autre langue se reconnaît sans la charger", async () => {
    const { speak, quoteOf } = await silent();
    speak("en", en);
    const line = { name: "Bo", text: "« Al : bonjour » d’accord" };
    expect(quoteOf(line, "en")).toBe('"Bo: d’accord" ');
  });
});
