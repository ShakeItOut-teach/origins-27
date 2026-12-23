import { partyOf } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  PARTY_MEMORY_KEY,
  afterSend,
  keptFor,
  preyTarget,
  readPartyMemory,
  savePartyMemory,
} from "./partyMemory";
import { deviceShelf } from "./shelf";

function shelf(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

const party = (counts: Partial<ReturnType<typeof partyOf>>) => ({ ...partyOf(), ...counts });

describe("la dernière troupe retenue (QV-07)", () => {
  it("un envoi refusé ne retient rien et ne compte rien", () => {
    expect(afterSend(false, "rival", true)).toEqual({ keep: null, counted: false });
  });

  it("un envoi parti retient le groupe ; le geste compte si c'était le groupe proposé", () => {
    expect(afterSend(true, "rival", true)).toEqual({ keep: "rival", counted: true });
    expect(afterSend(true, "prey", false)).toEqual({ keep: "prey", counted: false });
    expect(afterSend(true, undefined, false)).toEqual({ keep: null, counted: false });
  });

  it("l'animal d'un événement est le Léviathan, le reste une proie", () => {
    expect(preyTarget("e:1:2:3")).toBe("leviathan");
    expect(preyTarget("h:4:5")).toBe("prey");
  });

  it("rien de retenu : rien n'est proposé", () => {
    expect(readPartyMemory(shelf(), "prey")).toBeNull();
  });

  it("retient un groupe par sorte de cible, sans mélanger", () => {
    const store = shelf();
    expect(savePartyMemory(store, "prey", party({ hunter: 3 }))).toBe(true);
    expect(savePartyMemory(store, "rival", party({ hunter: 1 }))).toBe(true);
    expect(readPartyMemory(store, "prey")).toEqual(party({ hunter: 3 }));
    expect(readPartyMemory(store, "rival")).toEqual(party({ hunter: 1 }));
    expect(readPartyMemory(store, "leviathan")).toBeNull();
  });

  it("une sauvegarde abîmée ou d'une autre forme est ignorée", () => {
    expect(readPartyMemory(shelf({ [PARTY_MEMORY_KEY]: "{pas du json" }), "prey")).toBeNull();
    expect(readPartyMemory(shelf({ [PARTY_MEMORY_KEY]: "[1,2]" }), "prey")).toBeNull();
    const odd = JSON.stringify({ prey: { hunter: -2 }, rival: "trois" });
    expect(readPartyMemory(shelf({ [PARTY_MEMORY_KEY]: odd }), "prey")).toBeNull();
    expect(readPartyMemory(shelf({ [PARTY_MEMORY_KEY]: odd }), "rival")).toBeNull();
  });

  it("une ancienne sauvegarde sans une sorte de cellule la compte à zéro", () => {
    const old = JSON.stringify({ prey: { hunter: 2 } });
    expect(readPartyMemory(shelf({ [PARTY_MEMORY_KEY]: old }), "prey")).toEqual(
      party({ hunter: 2 }),
    );
  });

  it("sans stockage sur l'appareil, rien n'est retenu ni proposé", () => {
    expect(deviceShelf()).toBeNull();
    expect(savePartyMemory(null, "prey", partyOf())).toBe(false);
    expect(readPartyMemory(null, "prey")).toBeNull();
  });

  it("un appareil qui refuse d'écrire ne bloque rien", () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(savePartyMemory(full, "prey", party({ hunter: 1 }))).toBe(false);
  });

  it("propose le dernier groupe, dans la limite des cellules présentes", () => {
    const troops = party({ hunter: 5, armored: 2 });
    expect(keptFor(troops, party({ hunter: 3 }))).toEqual(party({ hunter: 2, armored: 2 }));
    expect(keptFor(troops, party({ hunter: 9 }))).toEqual(party({ armored: 2 }));
    expect(keptFor(troops, null)).toBeNull();
    // Plus aucune de ses cellules : tout le monde part, comme d'habitude.
    expect(keptFor(party({ armored: 2 }), party({ hunter: 3 }))).toBeNull();
  });
});
