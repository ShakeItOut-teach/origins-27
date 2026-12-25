/**
 * Le chef d'orchestre (ADR 0071) : il écoute le jeu et fait jouer le moteur. Aucun son avant le
 * premier geste du joueur ; le moteur n'est chargé qu'à ce moment (ou un peu avant, en
 * arrière-plan), donc il ne pèse rien au premier chargement. Onglet caché : silence.
 */
import { useEffect } from "react";
import type { DeviceKind } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { createPart, preload } from "../game/lazyPart";
import type { Part } from "../game/lazyPart";
import { musicHeld, onMusicHold } from "../game/musicHold";
import { onTabChange, openTab } from "../game/noteMove";
import { onCueAsked } from "../game/soundAsk";
import { cuesOf, eventCue, musicMoment, watchCues, watchOf } from "../game/soundCues";
import { HICCUP_GESTURE, changeGestures, openingGestures } from "../game/soundMeasure";
import type { SoundSettingsStore } from "../game/soundSettings";
import type { GameStore } from "../game/store";
import type { SoundEngine } from "./engine";

/** Ce que le chef d'orchestre attend du code du moteur, chargé à part. */
export interface EngineCode {
  readonly createSoundEngine: (seed: number) => SoundEngine | null;
}

/** La page : ses gestes, et si elle est cachée. */
export interface Page extends EventTarget {
  readonly hidden: boolean;
}

/** Toutes les 30 secondes, le jeu demande au navigateur si la carte son a manqué de son. */
export const HICCUP_CHECK_MS = 30_000;

export interface SoundDeps {
  readonly store: Pick<GameStore, "getState" | "subscribe" | "onEvents">;
  readonly settings: SoundSettingsStore;
  readonly device: DeviceKind;
}

interface Stage extends SoundDeps {
  readonly page: Page;
  readonly code: Part<EngineCode>;
}

/**
 * Le son d'un geste du joueur sur un bouton (charte G-22) : le clic de la matière ; un bouton
 * éteint qu'on touche quand même (`aria-disabled`, une cellule fille sous cadenas) sonne
 * `refuse`, court et sourd. Rien hors d'un bouton.
 */
export function buttonCue(event: Event): "click" | "refuse" | null {
  const target = event.target;
  if (typeof Element === "undefined" || !(target instanceof Element)) return null;
  const button = target.closest("button");
  if (button === null) return null;
  return button.getAttribute("aria-disabled") === "true" ? "refuse" : "click";
}

/**
 * Les gestes sont écoutés avant tout le reste. Écrit en objet : Node 22 ne retire pas un écouteur
 * posé avec `true` (la CI l'a vu), les navigateurs si.
 */
const CAPTURE = { capture: true } as const;

/** Branche les écouteurs de la page ; rend de quoi les retirer. */
function listen(page: Page, entries: readonly (readonly [string, (event: Event) => void])[]) {
  for (const [type, handler] of entries) page.addEventListener(type, handler, CAPTURE);
  return () => {
    for (const [type, handler] of entries) page.removeEventListener(type, handler, CAPTURE);
  };
}

/**
 * Le son qui hache (ADR 0084), noté une seule fois par visite : on compte les appareils, pas les
 * coupures. Le navigateur compte toujours une coupure quand le son (re)démarre : seules celles
 * d'après la première lecture qui suit comptent.
 */
function watchHiccups(device: DeviceKind) {
  let noted = false;
  let before: number | null = null;
  return {
    check(engine: SoundEngine | null): void {
      const count = engine?.hiccups() ?? null;
      if (noted || count === null) return;
      if (before !== null && count > before) {
        noted = true;
        noteGesture(HICCUP_GESTURE[device]);
      }
      before ??= count;
    },
    /** Le son vient de (re)démarrer : la prochaine lecture sert de départ. */
    restart(): void {
      before = null;
    },
  };
}

/** Branche le son sur le jeu ; rend de quoi tout débrancher. */
export function conduct({ store, settings, device, page, code }: Stage): () => void {
  let engine: SoundEngine | null = null;
  let alive = true;
  let watch = watchOf(store.getState());
  let last = settings.get();
  const hiccups = watchHiccups(device);
  const heard = () => (musicHeld() ? { ...last, music: 0 } : last);
  const scene = () => ({ day: watch.day, moment: musicMoment(watch, openTab()) });

  const tune = (): void => (page.hidden ? undefined : engine?.apply(heard()));
  const begin = (): void => {
    const loaded = code.read();
    if (!alive || page.hidden || engine !== null || loaded.status !== "ready") return;
    engine = loaded.value.createSoundEngine(store.getState().seed);
    if (engine === null) return;
    engine.apply(heard());
    engine.wake();
    engine.setScene(scene());
    for (const gesture of openingGestures(last, device)) noteGesture(gesture);
  };
  const onGesture = (): void => {
    if (engine !== null) engine.wake();
    else void code.start().then(begin);
    begin();
  };
  const onState = (): void => {
    const next = watchOf(store.getState());
    for (const cue of watchCues(watch, next)) engine?.play(cue);
    watch = next;
    engine?.setScene(scene());
  };
  const onSettings = (): void => {
    const next = settings.get();
    const heardMs = engine === null ? 0 : engine.age() * 1000;
    for (const gesture of changeGestures(last, next, heardMs)) noteGesture(gesture);
    last = next;
    hiccups.restart();
    engine?.apply(heard());
  };

  const stopPreload = preload(code);
  const hiccupCheck = setInterval(() => {
    hiccups.check(engine);
  }, HICCUP_CHECK_MS);
  const stops = [
    listen(page, [
      ["pointerdown", onGesture],
      ["keydown", onGesture],
      [
        "click",
        (event) => {
          const cue = buttonCue(event);
          if (cue !== null) engine?.play(cue);
        },
      ],
      [
        "visibilitychange",
        () => {
          hiccups.restart();
          tune();
          if (page.hidden) engine?.sleep();
          else engine?.wake();
        },
      ],
    ]),
    store.subscribe(onState),
    store.onEvents((events) => {
      for (const cue of cuesOf(events.map(eventCue))) engine?.play(cue);
    }),
    settings.subscribe(onSettings),
    onCueAsked((cue) => engine?.play(cue)),
    onMusicHold(tune),
    onTabChange(() => engine?.setScene(scene())),
  ];
  return () => {
    alive = false;
    stopPreload();
    clearInterval(hiccupCheck);
    for (const stop of stops) stop();
    engine?.close();
  };
}

const engineCode = createPart<EngineCode>(() => import("./engine"));

export function useSound({ store, settings, device }: SoundDeps): void {
  useEffect(
    () => conduct({ store, settings, device, page: document, code: engineCode }),
    [store, settings, device],
  );
}
