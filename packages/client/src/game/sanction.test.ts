// La fenêtre d'une sanction (R-142d2) : la sanction jointe à `/etat` se lit, même d'une sorte que
// le site ne connaît pas encore, qui n'a alors pas de fenêtre ; « J'ai compris » part au serveur.
import { describe, expect, it } from "vitest";
import { readSanctionNotice, sanctionTexts, sendSanctionSeen } from "./sanction";

describe("la sanction jointe à la visite", () => {
  it("se lit quand elle est là ; rien sinon, ni d'une réponse tordue", () => {
    expect(readSanctionNotice({ state: {}, sanction: { id: 3, sorte: "avertissement" } })).toEqual({
      id: 3,
      sorte: "avertissement",
    });
    expect(readSanctionNotice({ state: {} })).toBeNull();
    expect(readSanctionNotice({ sanction: { id: "3", sorte: "avertissement" } })).toBeNull();
    expect(readSanctionNotice(null)).toBeNull();
  });

  it("l'avertissement a sa fenêtre ; une sorte inconnue n'en a pas", () => {
    expect(sanctionTexts({ id: 3, sorte: "avertissement" })).toEqual({
      title: "sanction.warning.title",
      text: "sanction.warning.text",
    });
    expect(sanctionTexts({ id: 3, sorte: "avertissement_pille" })).toEqual({
      title: "sanction.warning.title",
      text: "sanction.raided.text",
    });
    expect(sanctionTexts({ id: 3, sorte: "bannissement" })).toBeNull();
    expect(sanctionTexts(null)).toBeNull();
  });
});

describe("« J'ai compris »", () => {
  const fake = (status: number | Error) => {
    const calls: { path: string; body: unknown }[] = [];
    const call = (path: string, body: unknown): Promise<Response> => {
      calls.push({ path, body });
      return status instanceof Error
        ? Promise.reject(status)
        : Promise.resolve(new Response("{}", { status }));
    };
    return { call, calls };
  };

  it("range cette sanction, et dit si le serveur l'a entendu", async () => {
    const ok = fake(200);
    expect(await sendSanctionSeen(ok.call, 3)).toBe(true);
    expect(ok.calls).toEqual([{ path: "sanction", body: { vue: 3 } }]);
    expect(await sendSanctionSeen(fake(500).call, 3)).toBe(false);
    expect(await sendSanctionSeen(fake(new Error("réseau")).call, 3)).toBe(false);
  });
});
