import { onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { noteGesture } from "../game/gestures";
import { reducedMotion } from "../game/motion";
import {
  NOTHING_SEEN,
  chestName,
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
  /** La rubrique « Stock » de l'onglet Quêtes est ouverte (ADR 0062) : on la regarde. */
  readonly open: boolean;
  /** Le bouton jusqu'où volent les objets qui arrivent : l'onglet Quêtes. */
  readonly anchor: RefObject<HTMLButtonElement | null>;
  /** Combien d'objets nouveaux attendent : la pastille de l'onglet et de la rubrique. */
  readonly onFresh: (count: number) => void;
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
 * Quand un objet nouveau arrive, son signe vole du milieu de l'écran jusqu'à l'onglet Quêtes,
 * qui sursaute une fois (ADR 0062). Avec « réduire les animations », rien ne vole : seule la
 * pastille de l'onglet apparaît.
 */
function useArrivals(count: number, button: RefObject<HTMLButtonElement | null>): Flight[] {
  const [flights, setFlights] = useState<Flight[]>([]);
  const before = useRef(count);
  const serial = useRef(0);
  const timers = useRef(new Set<number>());
  // Le stock qui disparaît pendant un vol n'est plus touché par sa minuterie.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) window.clearTimeout(timer);
      pending.clear();
    };
  }, []);
  useEffect(() => {
    const was = before.current;
    before.current = count;
    const target = button.current;
    if (count <= was || target === null || target.offsetParent === null) return;
    target.classList.remove("stock-arriving");
    target.getBoundingClientRect();
    target.classList.add("stock-arriving");
    if (reducedMotion()) return;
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
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setFlights((list) => list.filter((one) => one !== flight));
    }, FLIGHT_MS);
    timers.current.add(timer);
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
 * Le stock (tâche R-141), devenu la rubrique « Stock » de l'onglet Quêtes (ADR 0062) : les
 * coffres et les accélérateurs. Ce qui est nouveau met une pastille sur l'onglet, et son signe
 * vole jusqu'à lui ; ouvrir la rubrique, c'est le regarder.
 */
export function Stock({ state, lang, open, anchor, onFresh, onOpenChest, onOrder }: Props) {
  const items = stockItems(state);
  const [seen, remember] = useSeen(items);
  const fresh = freshInStock(items, seen);
  const flights = useArrivals(fresh.count, anchor);
  // Ce qui était nouveau à l'ouverture : son point reste le temps que la rubrique est ouverte.
  const [shown, setShown] = useState<StockFresh | null>(null);
  useEffect(() => {
    onFresh(fresh.count);
  }, [fresh.count, onFresh]);
  const look = (): void => {
    setShown(fresh);
    noteGesture("stockOpen");
    noteGesture("stockNewSeen", fresh.count);
    remember({ chests: items.chests, boosts: items.boosts });
  };
  const latest = useRef(look);
  useEffect(() => {
    latest.current = look;
  });
  useEffect(() => {
    if (open) latest.current();
    else setShown(null);
  }, [open]);

  return (
    <>
      {open && (
        <StockSheet
          state={state}
          lang={lang}
          items={items}
          fresh={shown ?? fresh}
          onOpenChest={onOpenChest}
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

function StockSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly items: StockItems;
  readonly fresh: StockFresh;
  readonly onOpenChest: () => void;
  readonly onOrder: (order: Order) => void;
}) {
  const { state, lang, items, fresh, onOrder } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const dot = <span className="stock-dot" role="img" aria-label={t("stock.new")} />;
  const why = useId();
  return (
    <SheetFrame
      title={t("stock.title")}
      testId="stock-sheet"
      closeLabel={t("action.close")}
      onClose={() => undefined}
    >
      <p className="sheet-role">{t("stock.role")}</p>
      {items.chests.length === 0 && items.boosts === 0 && (
        <p className="sheet-note" data-testid="stock-empty">
          {t("stock.empty")}
        </p>
      )}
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
                  {chestName(chest, t, onLand(state))}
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
          <BoostButton
            testId="stock-boost-construction"
            label={t("action.boostConstruction")}
            idle={state.construction === null ? t("stock.constructionIdle") : null}
            noteId={`${why}-construction`}
            onUse={() => {
              onOrder({ type: "useBoost", target: "construction" });
            }}
          />
          <BoostButton
            testId="stock-boost-research"
            label={t("action.boostResearch")}
            idle={state.research === null ? t("stock.researchIdle") : null}
            noteId={`${why}-research`}
            onUse={() => {
              onOrder({ type: "useBoost", target: "research" });
            }}
          />
        </section>
      )}
    </SheetFrame>
  );
}

/**
 * Un bouton d’accélérateur, discret : la fiche n’a qu’un bouton principal, « Ouvrir le coffre »
 * (charte, section 6). Sans chantier ou sans évolution en cours, il est éteint et dit à
 * côté ce qui manque et où le trouver (règle F-03).
 */
function BoostButton(props: {
  readonly testId: string;
  readonly label: string;
  readonly idle: string | null;
  readonly noteId: string;
  readonly onUse: () => void;
}) {
  return (
    <div className="stock-boost">
      <button
        type="button"
        className="button button-small button-quiet"
        data-testid={props.testId}
        disabled={props.idle !== null}
        aria-describedby={props.idle === null ? undefined : props.noteId}
        onClick={props.onUse}
      >
        {props.label}
      </button>
      {props.idle !== null && (
        <p className="sheet-note" id={props.noteId}>
          {props.idle}
        </p>
      )}
    </div>
  );
}
