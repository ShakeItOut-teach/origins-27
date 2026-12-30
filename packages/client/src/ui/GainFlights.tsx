import { MICRO, inFirstHour } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS, energyShown } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createFlightTimers } from "../game/flightTimers";
import type { Clock } from "../game/flightTimers";
import { energyRefill, grainCount, grainOffset, suddenGains } from "../game/gains";
import { onLootHome } from "../game/lootFlight";
import { reducedMotion } from "../game/motion";
import type { FlightKind } from "../game/lootFlight";
import "./GainFlights.css";

interface Props {
  readonly state: PlayerState;
  /** Ce que la cellule gagne par milliseconde, pour chaque ressource. */
  readonly rateOf: (id: ResourceId) => number;
  /** Un coffre est ouvert : son voile cache les compteurs, son butin partira à sa fermeture. */
  readonly chestOpen: boolean;
}

interface Grain {
  readonly key: string;
  readonly id: FlightKind;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly delay: number;
}

/** Le plus petit gain qu'on fête : un vingtième d'unité, pour que le tout premier toucher compte. */
const SMALLEST = MICRO / 20;
/** Un toucher compte comme l'origine d'un gain s'il date de moins que cela. */
const TOUCH_MS = 1500;
const FLIGHT_MS = 1100;
/** Les grains partent d'un peu autour du point de départ, jusqu'à cette distance (px). */
const SPREAD = 18;

const WINDOW_CLOCK: Clock = {
  set: (run, ms) => window.setTimeout(run, ms),
  clear: (timer) => {
    window.clearTimeout(timer);
  },
};

/** Le compteur d'une ressource ou de l'énergie, s'il est à l'écran ; il sursaute. */
function bump(id: FlightKind): HTMLElement | null {
  const counter = document.querySelector<HTMLElement>(`[data-testid="counter-${id}"]`);
  if (counter === null || counter.offsetParent === null) return null;
  // Le compteur sursaute : on relance son animation, même s'il sursautait déjà.
  counter.classList.remove("is-gaining");
  counter.getBoundingClientRect();
  counter.classList.add("is-gaining");
  return counter;
}

/** Les grains qui partent de `from` vers le compteur `target`. */
function grainsTo(
  id: FlightKind,
  from: { readonly x: number; readonly y: number },
  target: DOMRect,
  count: number,
  next: () => number,
): Grain[] {
  const made: Grain[] = [];
  for (let index = 0; index < count; index++) {
    const serial = next();
    const offset = grainOffset(serial, SPREAD);
    const x = from.x + offset.x;
    const y = from.y + offset.y;
    made.push({
      key: `${id}-${String(serial)}`,
      id,
      x,
      y,
      dx: target.x + 12 - x,
      dy: target.y + target.height * 0.3 - y,
      delay: index * 45,
    });
  }
  return made;
}

/**
 * La vie de l'écran : quand une ressource monte d'un coup, des grains partent de l'endroit que
 * le joueur vient de toucher (ou du milieu de la cellule) et volent jusqu'au compteur, qui
 * sursaute. Le signe de chaque grain est celui du compteur : hexagone, brique, grain rond.
 * Le butin d'un coffre part de l'endroit où il était écrit, quand le coffre se referme.
 * Avec « réduire les animations », rien ne vole : le compteur change, c'est tout.
 */
export function GainFlights({ state, rateOf, chestOpen }: Props) {
  const [grains, setGrains] = useState<readonly Grain[]>([]);
  const { resources, energy, now } = state;
  const refills = inFirstHour(state);
  const before = useRef({ resources, gauge: { energy, refills }, now });
  const touch = useRef({ x: 0, y: 0, at: -TOUCH_MS });
  const serial = useRef(0);
  const rates = useRef(rateOf);
  rates.current = rateOf;
  const chestOpenRef = useRef(chestOpen);
  chestOpenRef.current = chestOpen;
  const [timers] = useState(() => createFlightTimers(WINDOW_CLOCK));

  // Les grains encore en vol quand l'écran se ferme : on oublie leurs minuteries.
  useEffect(() => timers.clearAll, [timers]);

  useEffect(() => {
    const remember = (event: PointerEvent): void => {
      touch.current = { x: event.clientX, y: event.clientY, at: performance.now() };
    };
    window.addEventListener("pointerdown", remember, true);
    return () => {
      window.removeEventListener("pointerdown", remember, true);
    };
  }, []);

  const next = (): number => {
    serial.current += 1;
    return serial.current;
  };
  const launch = (made: readonly Grain[]): void => {
    if (made.length === 0) return;
    setGrains((list) => [...list, ...made]);
    timers.after(FLIGHT_MS, () => {
      setGrains((list) => list.filter((grain) => !made.includes(grain)));
    });
  };
  const launchRef = useRef(launch);
  launchRef.current = launch;

  // Le butin d'un coffre, quand le joueur le referme : il part d'où il était écrit.
  useEffect(
    () =>
      onLootHome((launches) => {
        const still = reducedMotion();
        const made: Grain[] = [];
        for (const item of launches) {
          const counter = bump(item.kind);
          if (counter === null || still) continue;
          made.push(
            ...grainsTo(item.kind, item, counter.getBoundingClientRect(), item.grains, next),
          );
        }
        launchRef.current(made);
      }),
    [],
  );

  useEffect(() => {
    const previous = before.current;
    const gauge = { energy, refills };
    before.current = { resources, gauge, now };
    const still = reducedMotion();
    const made: Grain[] = [];
    const frame = { elapsedMs: now - previous.now, chestOpen: chestOpenRef.current };
    const gains = suddenGains(RESOURCE_IDS, {
      ...frame,
      before: previous.resources,
      after: resources,
      rateOf: rates.current,
      unit: SMALLEST,
    });
    const refill = energyRefill(previous.gauge, gauge, frame);
    const flying: { readonly id: FlightKind; readonly count: number }[] = [
      ...gains.map(({ id, gain }) => ({ id, count: grainCount(gain, MICRO) })),
      ...(refill > 0 ? [{ id: "energy" as const, count: grainCount(energyShown(refill), 1) }] : []),
    ];
    for (const { id, count } of flying) {
      const counter = bump(id);
      if (counter === null || still) continue;
      const lens = document.querySelector<HTMLElement>(".lens:not([hidden])");
      const box = lens?.getBoundingClientRect();
      const touched = performance.now() - touch.current.at < TOUCH_MS;
      const from = touched
        ? touch.current
        : box !== undefined
          ? { x: box.x + box.width / 2, y: box.y + box.height / 2 }
          : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      made.push(...grainsTo(id, from, counter.getBoundingClientRect(), count, next));
    }
    launchRef.current(made);
  }, [resources, energy, refills, now]);

  return (
    <div className="flights" aria-hidden="true">
      {grains.map((grain) => (
        <span
          key={grain.key}
          className={`flight flight-${grain.id}`}
          style={
            {
              left: grain.x,
              top: grain.y,
              animationDelay: `${String(grain.delay)}ms`,
              "--dx": `${String(grain.dx)}px`,
              "--dy": `${String(grain.dy)}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
