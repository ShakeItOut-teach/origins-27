import { afterEach, describe, expect, it, vi } from "vitest";
import { TRACK_TIMEOUT_MS, TRACK_URL, loadTrack } from "./track";
import type { DecodeTrack, FetchTrack } from "./track";

const decoded: DecodeTrack = (bytes) =>
  Promise.resolve({ duration: bytes.byteLength } as unknown as AudioBuffer);

afterEach(() => {
  vi.useRealTimers();
});

describe("le chargement du morceau (ADR 0076)", () => {
  it("demande le morceau du site et le décode", async () => {
    const asked: string[] = [];
    const get: FetchTrack = (url) => {
      asked.push(url);
      return Promise.resolve(new Response(new ArrayBuffer(8)));
    };
    const track = await loadTrack(decoded, get);
    expect(asked).toEqual([TRACK_URL]);
    expect(track.duration).toBe(8);
  });

  it("une réponse en erreur est une panne, rien n'est décodé", async () => {
    const decode = vi.fn(decoded);
    const get: FetchTrack = () => Promise.resolve(new Response(null, { status: 404 }));
    await expect(loadTrack(decode, get)).rejects.toThrow("404");
    expect(decode).not.toHaveBeenCalled();
  });

  it("une demande qui ne répond pas est coupée au bout de la durée maximale", async () => {
    vi.useFakeTimers();
    const hang: FetchTrack = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => {
          reject(new Error("coupée"));
        });
      });
    const result = loadTrack(decoded, hang).then(
      () => "chargé",
      () => "panne",
    );
    await vi.advanceTimersByTimeAsync(TRACK_TIMEOUT_MS - 1);
    let settled = "en attente";
    void result.then((value) => {
      settled = value;
    });
    await Promise.resolve();
    expect(settled).toBe("en attente");
    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toBe("panne");
  });
});
