import type { Gesture } from "@o27/data";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { noteGesture } from "../game/gestures";
import {
  closesRail,
  hidesReading,
  hidesTarget,
  staysOpen,
  toggleRail,
  wakeRail,
} from "../game/infoRail";
import { panelOpen } from "../game/screenBusy";
import { useBackKey } from "../game/useBackKey";
import type { RailOpening, ScreenRect } from "../game/infoRail";
import { useNameBubble } from "./NameBubble";
import "./InfoRail.css";

/** Un repère : une icône, et ce qu'elle ouvre. */
export interface RailItem {
  readonly id: string;
  /** Le nom du repère, montré au survol et donné au contenu ouvert. */
  readonly label: string;
  /** Ce que dit le lecteur d'écran sur l'icône : le nom, et le nombre ou l'étape. */
  readonly voice: string;
  readonly icon: ReactNode;
  /** Une alerte : le repère est garance. */
  readonly danger?: boolean;
  readonly badge?: string;
  readonly count?: string;
  /** Quand cette valeur change, le repère s'ouvre de lui-même (un nouvel objectif de tuto). */
  readonly wake?: string;
  /** Compté quand le joueur l'ouvre d'un toucher (règle C-17). */
  readonly gesture: Gesture;
  /** Le contenu, calculé seulement quand le repère est ouvert. */
  readonly body: (leave: () => void) => ReactNode;
}

function buttonClass(item: RailItem, isOpen: boolean): string {
  return [
    "info-rail-button",
    ...(item.danger === true ? ["is-danger"] : []),
    ...(item.count !== undefined ? ["has-count"] : []),
    ...(isOpen ? ["is-open"] : []),
  ].join(" ");
}

/** Le repère ouvert, et comment il s'est ouvert. */
type Opened = { readonly id: string; readonly how: RailOpening } | null;
type SetOpened = (opened: Opened) => void;

/** Ouvre ce qui se réveille, sans jamais fermer ce que le joueur lit (`game/infoRail.ts`). */
function useWake(items: readonly RailItem[], opened: Opened, setOpened: SetOpened) {
  const seen = useRef<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    if (panelOpen(document)) return;
    const open = opened?.id ?? null;
    const woken = wakeRail(seen.current, items, open);
    seen.current = woken.seen;
    if (woken.open !== open)
      setOpened(woken.open === null ? null : { id: woken.open, how: "wake" });
  }, [items, opened, setOpened]);
}

type RootRef = { readonly current: HTMLElement | null };

function closeToIcon(setOpened: SetOpened, rootRef: RootRef): void {
  setOpened(null);
  rootRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
}

/** Un toucher hors des repères referme la bulle ; Échap aussi, et rend le focus à l'icône. */
function useClose(opened: Opened, setOpened: SetOpened, rootRef: RootRef) {
  useEffect(() => {
    if (opened === null) return;
    const holds = (node: unknown) =>
      node instanceof Node && rootRef.current?.contains(node) === true;
    const onPointer = (event: PointerEvent) => {
      if (closesRail({ kind: "pointer", inside: holds(event.target) })) setOpened(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (!closesRail({ kind: "key", key: event.key })) return;
      if (holds(document.activeElement)) closeToIcon(setOpened, rootRef);
      else setOpened(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [opened, setOpened, rootRef]);
}

/**
 * Les repères (ADR 0085), dans la barre du haut, en ligne, juste à gauche de la bouée (ADR 0128) :
 * une petite icône par information (ADR 0089 : un appui long montre son
 * nom). Toucher une icône ouvre son contenu sous la barre, sans voile : le reste de l'écran reste
 * jouable. Il se pose devant la rangée des rubriques et la page, qui ne bougent pas (ADR 0130).
 * Un repère ouvert de lui-même se referme s'il cacherait `avoid` (l'élément que montre un tuto) ; ouvert d'un toucher, il
 * reste, pour que « Passer » soit toujours à portée.
 */
export function InfoRail(props: {
  readonly name: string;
  readonly items: readonly RailItem[];
  readonly avoid: (ScreenRect & { readonly inRail: boolean }) | null;
}) {
  const { items, avoid } = props;
  const [opened, setOpened] = useState<Opened>(null);
  const rootRef = useRef<HTMLElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  useWake(items, opened, setOpened);
  useClose(opened, setOpened, rootRef);
  const { bind, bubble } = useNameBubble();
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (opened === null || pop === null || avoid === null) return;
    const box = pop.getBoundingClientRect();
    const reading = document.querySelector("[data-rail-clear]")?.getBoundingClientRect() ?? null;
    if (!staysOpen(opened.how, hidesTarget(box, avoid) || hidesReading(box, reading)))
      setOpened(null);
  }, [opened, avoid]);

  const leave = (): void => {
    closeToIcon(setOpened, rootRef);
  };
  useBackKey(leave, Number(items.some(({ id }) => id === opened?.id)));

  if (items.length === 0) return null;
  return (
    <nav className="info-rail" ref={rootRef} aria-label={props.name}>
      <ul className="info-rail-list">
        {items.map((item) => {
          const isOpen = item.id === opened?.id;
          const popId = `${baseId}-${item.id}`;
          return (
            <li key={item.id} className="info-rail-item">
              <button
                type="button"
                className={buttonClass(item, isOpen)}
                data-testid={`rail-${item.id}`}
                aria-label={item.voice}
                title={item.label}
                aria-expanded={isOpen}
                aria-controls={isOpen ? popId : undefined}
                onClick={() => {
                  const next = toggleRail(opened?.id ?? null, item.id);
                  if (next.opened) noteGesture(item.gesture);
                  setOpened(next.open === null ? null : { id: next.open, how: "touch" });
                }}
                {...bind(item.label)}
              >
                {item.icon}
                {item.count !== undefined && (
                  <span
                    className="info-rail-count"
                    aria-hidden="true"
                    data-testid={`count-${item.id}`}
                  >
                    {item.count}
                  </span>
                )}
                {item.badge !== undefined && (
                  <span
                    className="info-rail-badge"
                    aria-hidden="true"
                    data-testid={`badge-${item.id}`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
              {isOpen && (
                <div
                  ref={popRef}
                  id={popId}
                  className="info-rail-pop"
                  role="region"
                  aria-label={item.label}
                  data-testid={`pop-${item.id}`}
                >
                  {item.body(leave)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {bubble}
    </nav>
  );
}
