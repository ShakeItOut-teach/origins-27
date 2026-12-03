import type { PlayerState, RewardChest } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { noteGesture } from "../game/gestures";
import {
  NOTHING_SEEN,
  freshInStock,
  readSeen,
  saveSeen,
  settleSeen,
  stockItems,
} from "../game/stock";
import type { StockFresh, StockItems, StockSeen } from "../game/stock";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { SheetFrame } from "./SheetFrame";
import "./Stock.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ouvre le premier coffre, comme avant : le joueur le touche lui-même. */
  readonly onOpenChest: () => void;
  readonly onOrder: (order: Order) => void;
}

/** Le stockage de l'appareil ; `null` s'il est refusé : le stock marche alors sans mémoire. */
function shelf(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Le vol d'un objet vers le bouton : moins d'une seconde, comme les grains de ressources. */
const FLIGHT_MS = 900;

interface Flight {
  readonly key: number;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

/**
 * Quand un objet nouveau arrive, son signe vole du milieu de l'écran jusqu'au bouton du stock,
 * qui sursaute. Avec « réduire les animations », rien ne vole : le point rouge apparaît.
 */
function useArrivals(count: number, button: RefObject<HTMLButtonElement | null>): Flight[] {
  const [flights, setFlights] = useState<Flight[]>([]);
  const before = useRef(count);
  const serial = useRef(0);
  useEffect(() => {
    const was = before.current;
    before.current = count;
    const target = button.current;
    if (count <= was || target === null || target.offsetParent === null) return;
    target.classList.remove("is-arriving");
    target.getBoundingClientRect();
    target.classList.add("is-arriving");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = target.getBoundingClientRect();
    const x = window.innerWidth / 2;
    const y = window.innerHeight / 2;
    serial.current += 1;
    const flight = {
      key: serial.current,
      x,
      y,
      dx: box.x + box.width / 2 - x,
      dy: box.y + box.height / 2 - y,
    };
    setFlights((list) => [...list, flight]);
    window.setTimeout(() => {
      setFlights((list) => list.filter((one) => one !== flight));
    }, FLIGHT_MS);
  }, [count, button]);
  return flights;
}

/** Ce qui a été vu, gardé sur l'appareil et remis au pas du stock (coffres ouverts, dépenses). */
function useSeen(items: StockItems): readonly [StockSeen, (seen: StockSeen) => void] {
  const [seen, setSeen] = useState<StockSeen>(() => {
    const storage = shelf();
    return storage === null ? NOTHING_SEEN : readSeen(storage);
  });
  const remember = (next: StockSeen): void => {
    setSeen(next);
    const storage = shelf();
    if (storage !== null) saveSeen(storage, next);
  };
  const settled = settleSeen(seen, items);
  useEffect(() => {
    if (settled !== seen) remember(settled);
  });
  return [settled, remember];
}

/**
 * Le stock (tâche R-141) : un bouton qui prend la place de « Coffres à ouvrir », avec un point
 * rouge quand un objet nouveau y est, et une fiche qui montre les coffres et les accélérateurs.
 */
export function Stock({ state, lang, onOpenChest, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const items = stockItems(state);
  const [seen, remember] = useSeen(items);
  const fresh = freshInStock(items, seen);
  const button = useRef<HTMLButtonElement>(null);
  const flights = useArrivals(fresh.count, button);
  // Ce qui était nouveau à l'ouverture : son point reste le temps que la fiche est ouverte.
  const [open, setOpen] = useState<StockFresh | null>(null);
  const empty = items.chests.length === 0 && items.boosts === 0;
  useEffect(() => {
    if (empty) setOpen(null);
  }, [empty]);

  const look = (): void => {
    setOpen(fresh);
    noteGesture("stockOpen");
    for (let index = 0; index < fresh.count; index++) noteGesture("stockNewSeen");
    remember({ chests: items.chests, boosts: items.boosts });
  };
  const label =
    fresh.count === 0
      ? t("stock.title")
      : fresh.count === 1
        ? t("stock.newOne")
        : t("stock.newMany").replace("{n}", String(fresh.count));

  return (
    <>
      {!empty && (
        <button
          ref={button}
          type="button"
          className={`quests-open stock-open${items.chests.length > 0 ? " has-chest" : ""}`}
          data-testid="stock-open"
          aria-label={label}
          onClick={look}
        >
          {t("stock.title")}
          <span className="badge">{items.chests.length + items.boosts}</span>
          {fresh.count > 0 && <span className="stock-dot" aria-hidden="true" />}
        </button>
      )}
      {open !== null && !empty && (
        <StockSheet
          state={state}
          lang={lang}
          items={items}
          fresh={open}
          onClose={() => {
            setOpen(null);
          }}
          onOpenChest={() => {
            setOpen(null);
            onOpenChest();
          }}
          onOrder={onOrder}
        />
      )}
      {flights.length > 0 && (
        <div className="flights" aria-hidden="true">
          {flights.map((flight) => (
            <span
              key={flight.key}
              className="flight stock-flight"
              style={
                {
                  left: flight.x,
                  top: flight.y,
                  "--dx": `${String(flight.dx)}px`,
                  "--dy": `${String(flight.dy)}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

function chestName(chest: RewardChest, t: (key: TextKey) => string): string {
  const league =
    chest.kind === "league" ? ` · ${t(`league.${String(chest.level)}.name` as TextKey)}` : "";
  return `${t(`chest.kind.${chest.kind}`)}${league}`;
}

function StockSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly items: StockItems;
  readonly fresh: StockFresh;
  readonly onClose: () => void;
  readonly onOpenChest: () => void;
  readonly onOrder: (order: Order) => void;
}) {
  const { state, lang, items, fresh, onOrder } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const dot = <span className="stock-dot" role="img" aria-label={t("stock.new")} />;
  const idle = state.construction === null && state.research === null;
  return (
    <SheetFrame
      title={t("stock.title")}
      testId="stock-sheet"
      closeLabel={t("action.close")}
      onClose={props.onClose}
    >
      <p className="sheet-role">{t("stock.role")}</p>
      {items.chests.length > 0 && (
        <section className="stock-row" data-testid="stock-chests">
          <h3>
            {t("label.chests")} · {items.chests.length}
          </h3>
          <ul className="stock-list">
            {state.chests.map((chest, index) => {
              const id = items.chests[index] ?? String(index);
              return (
                <li key={id}>
                  {chestName(chest, t)}
                  {fresh.chests.includes(id) && dot}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="button button-small"
            data-testid="stock-open-chest"
            onClick={props.onOpenChest}
          >
            {t("action.openChest")}
          </button>
        </section>
      )}
      {items.boosts > 0 && (
        <section className="stock-row" data-testid="stock-boosts">
          <h3>
            {t("stock.boosts")} · {items.boosts}
            {fresh.boosts > 0 && dot}
          </h3>
          <p>{t("boost.text").replace("{t}", formatAway(BALANCE.boost.minutes * 60_000, lang))}</p>
          {state.construction !== null && (
            <button
              type="button"
              className="button button-small"
              data-testid="stock-boost-construction"
              onClick={() => {
                onOrder({ type: "useBoost", target: "construction" });
              }}
            >
              {t("action.boostConstruction")}
            </button>
          )}
          {state.research !== null && (
            <button
              type="button"
              className="button button-small"
              data-testid="stock-boost-research"
              onClick={() => {
                onOrder({ type: "useBoost", target: "research" });
              }}
            >
              {t("action.boostResearch")}
            </button>
          )}
          {idle && <p className="sheet-note">{t("stock.boostsIdle")}</p>}
        </section>
      )}
    </SheetFrame>
  );
}
