import { CHAT_COMFORT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { askChat, quoteOf, readHidden, takeBackLeft } from "./chat";

const NOW = 1_800_000_000_000;

describe("la discussion vue du client (QV-14, QV-15)", () => {
  it("« Répondre » cite le début du message, sans reciter une citation", () => {
    expect(quoteOf({ name: "Ana", text: "On attaque à minuit" }, "fr")).toBe(
      "« Ana : On attaque à minuit » ",
    );
    const long = "a".repeat(CHAT_COMFORT.quoteLength + 20);
    const quoted = quoteOf({ name: "Ben", text: long }, "fr");
    expect(quoted.endsWith("… » ")).toBe(true);
    expect(quoted.length).toBeLessThanOrEqual(CHAT_COMFORT.quoteLength + "« Ben :  » ".length);
    // Une réponse à une réponse ne garde que ce qui suit la première citation.
    expect(quoteOf({ name: "Clé", text: "« Ana : On attaque » Je viens" }, "fr")).toBe(
      "« Clé : Je viens » ",
    );
  });

  it("une citation écrite avant les espaces insécables (ADR 0118) n'est pas recitée", () => {
    // Les messages gardés en base, et ceux des sites restés ouverts, ont des espaces ordinaires.
    expect(quoteOf({ name: "Clé", text: "« Ana : On attaque » Je viens" }, "fr")).toBe(
      "«\u00a0Clé\u00a0: Je viens\u00a0» ",
    );
  });

  it("en anglais, les guillemets de l'anglais ; une citation de l'autre langue n'est pas recitée", () => {
    expect(quoteOf({ name: "Ana", text: "Attack at midnight" }, "en")).toBe(
      '"Ana: Attack at midnight" ',
    );
    expect(quoteOf({ name: "Ben", text: "« Ana : On attaque » Je viens" }, "en")).toBe(
      '"Ben: Je viens" ',
    );
    expect(quoteOf({ name: "Clé", text: '"Ana: Attack" Coming' }, "fr")).toBe("« Clé : Coming » ");
    expect(quoteOf({ name: "Dan", text: '"Pas fermé' }, "fr")).toBe('« Dan : "Pas fermé » ');
  });

  it("le message et le nom cités restent tels quels, même avec « $ » ou des accolades", () => {
    expect(quoteOf({ name: "Ana", text: "10 $$ et $& puis $' et $`" }, "fr")).toBe(
      "« Ana : 10 $$ et $& puis $' et $` » ",
    );
    expect(quoteOf({ name: "{text}", text: "Salut" }, "fr")).toBe("« {text} : Salut » ");
    expect(quoteOf({ name: "Ben", text: "{name} vient" }, "en")).toBe('"Ben: {name} vient" ');
  });

  it("« Retirer » : son propre message, pendant la durée permise, avec les secondes qui restent", () => {
    const mine = { mine: true, at: NOW };
    expect(takeBackLeft(mine, NOW)).toBe(CHAT_COMFORT.takeBackSeconds);
    expect(takeBackLeft(mine, NOW + 1500)).toBe(CHAT_COMFORT.takeBackSeconds - 1);
    expect(takeBackLeft(mine, NOW + CHAT_COMFORT.takeBackSeconds * 1000)).toBeNull();
    expect(takeBackLeft({ mine: false, at: NOW }, NOW)).toBeNull();
  });

  it("la liste des masqués se relit champ par champ ; un serveur d'avant n'en envoie pas", () => {
    expect(
      readHidden({
        hidden: [{ slot: 4, name: "Eva" }, { slot: "x", name: "Mal" }, { name: "Sans place" }],
      }),
    ).toEqual([{ slot: 4, name: "Eva" }]);
    expect(readHidden({ messages: [] })).toEqual([]);
    expect(readHidden(null)).toEqual([]);
  });

  it("la demande part au chemin « discussion », la réponse donne messages et masqués", async () => {
    const sent: unknown[] = [];
    const call = (path: string, body: unknown): Promise<Response> => {
      sent.push([path, body]);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            status: "done",
            messages: [{ id: 1, slot: 2, name: "Ben", text: "Salut", at: NOW, mine: false }],
            hidden: [{ slot: 4, name: "Eva" }],
          }),
          { status: 200 },
        ),
      );
    };
    const result = await askChat(call, { masquer: 3 });
    expect(sent).toEqual([["discussion", { masquer: 3 }]]);
    expect(result).toEqual({
      status: "done",
      messages: [
        { id: 1, slot: 2, name: "Ben", text: "Salut", at: NOW, mine: false, reported: false },
      ],
      hidden: [{ slot: 4, name: "Eva" }],
    });
    const closed = await askChat(() => Promise.resolve(new Response("{}", { status: 403 })), {});
    expect(closed).toEqual({ status: "closed", messages: [], hidden: [] });
    const down = await askChat(() => Promise.reject(new Error("réseau")), { retirer: 1 });
    expect(down).toEqual({ status: "failed" });
  });

  it("dit qu'une quête est finie quand le serveur le dit, et jamais sinon", async () => {
    const answer = (more: object) => () =>
      Promise.resolve(new Response(JSON.stringify({ messages: [], hidden: [], ...more })));
    expect(await askChat(answer({ quest: true }), {})).toHaveProperty("quest", true);
    expect(await askChat(answer({}), {})).not.toHaveProperty("quest");
    expect(await askChat(answer({ quest: "oui" }), {})).not.toHaveProperty("quest");
  });
});
