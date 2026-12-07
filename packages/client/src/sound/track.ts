/**
 * Le morceau de la musique (ADR 0076), servi tel quel par le site. Il n'est demandé qu'au départ
 * de la musique, jamais à l'ouverture. Ce n'est pas le serveur du jeu : il ne passe pas par
 * `api.ts`, mais il a sa durée maximale, et une panne est réessayée au départ suivant.
 */
export const TRACK_URL = "/musique/underwater-exploration.mp3";
/** 1,6 Mo : une minute suffit même sur un réseau de téléphone lent. Au-delà, c'est une panne. */
export const TRACK_TIMEOUT_MS = 60_000;

export type FetchTrack = (url: string, init: { signal: AbortSignal }) => Promise<Response>;
export type DecodeTrack = (bytes: ArrayBuffer) => Promise<AudioBuffer>;

/** Le morceau décodé ; une panne (réseau, durée dépassée, format refusé) rejette la promesse. */
export async function loadTrack(
  decode: DecodeTrack,
  get: FetchTrack = (url, init) => fetch(url, init),
): Promise<AudioBuffer> {
  const stop = new AbortController();
  const timer = setTimeout(() => {
    stop.abort();
  }, TRACK_TIMEOUT_MS);
  try {
    const response = await get(TRACK_URL, { signal: stop.signal });
    if (!response.ok) throw new Error(`musique : ${String(response.status)}`);
    return await decode(await response.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}
