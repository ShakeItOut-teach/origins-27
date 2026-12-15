import type { Gesture } from "@o27/data";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { noteGesture } from "../game/gestures";
import { closesRail, hidesTarget, staysOpen, toggleRail, wakeRail } from "../game/infoRail";
import type { Box, RailOpening } from "../game/infoRail";
import { useNameBubble } from "./NameBubble";
import "./InfoRail.css";

/** Un repère de la colonne : une icône, et ce qu'elle ouvre. */
export interface RailItem {
  readonly id: string;
  /** Le nom du repère, montré au survol et donné au contenu ouvert. */
  readonly label: string;
  /** Ce que dit le lecteur d'écran sur l'icône : le nom, et le nombre ou l'étape. */
  readonly voice: string;
  readonly icon: ReactNode;
  /** Une alerte : le repère est garance. */
  readonly danger?: boolean;
  /** Une petite marque sur l'icône : un nombre, des étapes. */
  readonly badge?: string;
  /** Quand cette valeur change, le repère s'ouvre de lui-même (un nouvel objectif de tuto). */
  readonly wake?: string;
  /** Compté quand le joueur l'ouvre d'un toucher (règle C-17). */
  readonly gesture: Gesture;
  /** Le contenu, calculé seulement quand le repère est ouvert. */
  readonly body: () => ReactNode;
}

/** Le repère ouvert, et comment il s'est ouvert. */
type Opened = { readonly id: string; readonly how: RailOpening } | null;
type SetOpened = (opened: Opened) => void;

/** Ouvre ce qui se réveille, sans jamais fermer ce que le joueur lit (`game/infoRail.ts`). */
function useWake(items: readonly RailItem[], opened: Opened, setOpened: SetOpened) {
  const seen = useRef<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    const open = opened?.id ?? null;
    const woken = wakeRail(seen.current, items, open);
    seen.current = woken.seen;
    if (woken.open !== open)
      setOpened(woken.open === null ? null : { id: woken.open, how: "wake" });
  }, [items, opened, setOpened]);
}

/** Un toucher hors de la colonne la referme ; Échap aussi, et rend le focus à l'icône. */
function useClose(
  opened: Opened,
  setOpened: SetOpened,
  rootRef: { readonly current: HTMLElement | null },
) {
  useEffect(() => {
    if (opened === null) return;
    const holds = (node: unknown) =>
      node instanceof Node && rootRef.current?.contains(node) === true;
    const onPointer = (event: PointerEvent) => {
      if (closesRail({ kind: "pointer", inside: holds(event.target) })) setOpened(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (!closesRail({ kind: "key", key: event.key })) return;
      const focused = holds(document.activeElement);
      setOpened(null);
      if (focused) rootRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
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
 * La hauteur de ce qu'ouvre un repère, écrite dans `--rail-pop-room` : au téléphone, la bulle se
 * pose sous la barre du haut et la page descend d'autant, pour que rien ne soit caché dessous
 * (15/12/2026). Rien d'ouvert : la variable disparaît.
 */
function usePopRoom(popRef: { readonly current: HTMLElement | null }, open: string | null): void {
  useLayoutEffect(() => {
    const node = popRef.current;
    const root = document.documentElement;
    if (open === null || node === null) return;
    const write = () => {
      root.style.setProperty("--rail-pop-room", `${String(node.offsetHeight)}px`);
    };
    write();
    const watch = new ResizeObserver(write);
    watch.observe(node);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--rail-pop-room");
    };
  }, [popRef, open]);
}

/**
 * La colonne des repères, à gauche sous les compteurs (ADR 0085) : une petite icône par
 * information, gravée et sans texte (ADR 0089 : un appui long montre son nom). Toucher une
 * icône ouvre son contenu à côté, sans voile : le reste de l'écran
 * reste jouable. Un repère ouvert de lui-même se referme s'il cacherait `avoid` (l'élément que
 * montre un tuto) ; ouvert d'un toucher, il reste, pour que « Passer » soit toujours à portée.
 */
export function InfoRail(props: {
  readonly name: string;
  readonly items: readonly RailItem[];
  readonly avoid: (Box & { readonly inRail: boolean }) | null;
}) {
  const { items, avoid } = props;
  const [opened, setOpened] = useState<Opened>(null);
  const rootRef = useRef<HTMLElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  useWake(items, opened, setOpened);
  useClose(opened, setOpened, rootRef);
  usePopRoom(popRef, opened?.id ?? null);
  const { bind, bubble } = useNameBubble();
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (opened === null || pop === null || avoid === null) return;
    if (!staysOpen(opened.how, hidesTarget(pop.getBoundingClientRect(), avoid))) setOpened(null);
  }, [opened, avoid]);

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
                className={`info-rail-button${item.danger === true ? " is-danger" : ""}${isOpen ? " is-open" : ""}`}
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
                  {item.body()}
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
