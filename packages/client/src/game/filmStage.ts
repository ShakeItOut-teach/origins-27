import type { FilmShown, FilmStage } from "./filmPlayer";
import { mayPlayFilm } from "./filmPlayer";
import { noteGesture } from "./gestures";
import { onReducedMotionChange, reducedMotion } from "./motion";

const CALM_TIMEOUT_MS = 1500;
const CALM_FALLBACK_MS = 300;

function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: CALM_TIMEOUT_MS });
    return () => {
      window.cancelIdleCallback(id);
    };
  }
  const timer = window.setTimeout(run, CALM_FALLBACK_MS);
  return () => {
    window.clearTimeout(timer);
  };
}

function whenCalm(run: () => void): () => void {
  if (document.readyState === "complete") return whenIdle(run);
  let cancel = (): void => undefined;
  const loaded = (): void => {
    cancel = whenIdle(run);
  };
  window.addEventListener("load", loaded, { once: true });
  return () => {
    window.removeEventListener("load", loaded);
    cancel();
  };
}

export function filmFits(): boolean {
  const connection: unknown =
    typeof navigator === "undefined" ? null : Reflect.get(navigator, "connection");
  return mayPlayFilm(connection, reducedMotion());
}

export function filmStage(tell: (shown: FilmShown) => void): FilmStage {
  return {
    page: document,
    whenCalm,
    nextFrame: (run) => window.requestAnimationFrame(run),
    dropFrame: (id) => {
      window.cancelAnimationFrame(id);
    },
    everySecond(run) {
      const timer = window.setInterval(run, 1000);
      return () => {
        window.clearInterval(timer);
      };
    },
    onLessMotion: (run) =>
      onReducedMotionChange((reduced) => {
        if (reduced) run();
      }),
    note: noteGesture,
    tell,
  };
}
