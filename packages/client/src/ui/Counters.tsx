import { capacity, incomingRaid, isFull, netRate, nextEnergyIn } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { ResourceId, TextKey } from "@o27/data";
import { openAttack } from "../game/attack";
import { fillText } from "../game/researchTree";
import { perMinute, recentTaps } from "../game/taps";
import { useBarThrough } from "../game/barThrough";
import { noteGesture } from "../game/gestures";
import { onPaper, useRoom } from "../game/useRoom";
import type { Tap } from "../game/taps";
import { formatAmount, formatDuration, formatPerMinute, formatShort } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { ResourceSheet } from "./ResourceSheet";
import { AttackBand, AttackSheet } from "./AttackBand";
import { useRef, useState } from "react";
import "./Counters.css";

type Translate = (key: TextKey) => string;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly t: Translate;
  readonly ids: readonly ResourceId[];
  readonly rates: boolean;
  readonly energy: boolean;
  readonly taps: readonly Tap[];
  /** L'heure de l'appareil, celle des touchers. */
  readonly wall: number;
  /** Change à chaque toucher sur une réserve pleine : le compteur d'ATP tremble. */
  readonly fullFlash: number;
  /** L'heure de l'attaque annoncée (ADR 0102) : la bande se pose sous les ressources. */
  readonly attack: number | null;
}

/** La phrase du gain par minute : gagnée ou perdue, longue ou courte. */
function rateKey(total: number, short: boolean): TextKey {
  if (short) return total >= 0 ? "counter.rateShort.gain" : "counter.rateShort.loss";
  return total >= 0 ? "counter.rate.gain" : "counter.rate.loss";
}

/** Le gain par minute d'une ressource, et ce que les derniers touchers y ajoutent. */
function RateLine(props: {
  readonly perMs: number;
  readonly taps: ReturnType<typeof recentTaps>;
  /** La forme courte (« /min ») quand l'énergie prend aussi sa place. */
  readonly short: boolean;
  readonly lang: Lang;
  readonly t: Translate;
  readonly testId: string;
}) {
  const { taps, lang, t } = props;
  const total = perMinute(props.perMs, taps.gained);
  const amount = formatPerMinute(Math.abs(total), lang);
  return (
    <span
      className={`counter-rate${total < 0 ? " is-negative" : ""}${taps.tapping ? " is-tapping" : ""}`}
      data-testid={props.testId}
    >
      {fillText(t(rateKey(total, props.short)), { n: amount })}
      {taps.gained > 0 && (
        <strong key={taps.last} className="counter-tap" data-testid="rate-tap">
          {fillText(t("counter.gain"), { n: formatPerMinute(taps.gained, lang) })}
        </strong>
      )}
    </span>
  );
}

/**
 * Un compteur de ressource : l'icône, le nombre, ce que la réserve garde au plus, son nom, le
 * gain par minute. Il se touche : sa fiche dit d'où vient la ressource (retour du 13/12/2026).
 */
export function Counter(p: {
  readonly id: ResourceId;
  readonly props: Props;
  readonly onOpen: (id: ResourceId) => void;
}) {
  const { id, props } = p;
  const { state, lang, t } = props;
  const taps = recentTaps(id === "sugar" ? props.taps : [], props.wall);
  const full = isFull(state, id);
  const rate = netRate(state, id);
  const shake = id === "sugar" && props.fullFlash > 0 && full;
  return (
    <button
      type="button"
      className={`counter counter-button${full ? " is-full" : ""}${shake ? " shake" : ""}`}
      data-testid={`counter-${id}`}
      onClick={() => {
        noteGesture("resourceSheet");
        p.onOpen(id);
      }}
    >
      <ResourceIcon id={id} />
      <span className="counter-value">{formatAmount(state.resources[id], lang)}</span>
      <span className="counter-label">{full ? t("state.full") : t(`resource.${id}`)}</span>
      <span className="counter-sub">
        {((props.rates && rate !== 0) || taps.gained > 0) && (
          <RateLine
            perMs={rate}
            taps={taps}
            short={props.energy}
            lang={lang}
            t={t}
            testId={`rate-${id}`}
          />
        )}
        <span className="counter-cap" data-testid={`cap-${id}`}>
          {fillText(t("counter.cap"), { n: formatShort(capacity(state, id), lang) })}
        </span>
      </span>
    </button>
  );
}

/** L'énergie, et le temps avant la suivante. */
function EnergyCounter({
  state,
  lang,
  t,
}: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly t: Translate;
}) {
  const next = nextEnergyIn(state);
  return (
    <div className="counter counter-energy" data-testid="counter-energy">
      <EnergyIcon />
      <span className="counter-value">
        {state.energy}
        <small>{fillText(t("counter.of"), { n: BALANCE.energy.max })}</small>
      </span>
      <span className="counter-label">{t("label.energy")}</span>
      {state.energy < BALANCE.energy.max && (
        <span className="counter-rate" data-testid="energy-next">
          {fillText(t("counter.energyNext"), { t: formatDuration(next, lang) })}
        </span>
      )}
    </div>
  );
}

/**
 * Les compteurs, épinglés en haut de l'écran (ADR 0085) : chaque ressource montrée et son gain
 * par minute, puis l'énergie. Leur hauteur écarte la page (`--counters-room`). La barre ne se
 * touche pas : le doigt passe au travers (ADR 0091), et chaque toucher qui la traverse est compté.
 * Seuls les compteurs de ressource se touchent : ils ouvrent leur fiche (retour du 13/12/2026).
 */
export function Counters(props: Props) {
  const bar = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<ResourceId | null>(null);
  // La fiche de l'attaque ouverte : celle de cette heure-là seulement, pas de la suivante.
  const [opened, setOpened] = useState<number | null>(null);
  const attack = props.attack;
  useRoom(bar, "--counters-room");
  // Sa hauteur sur le papier : la rangée des rubriques la garde devant l'océan (ADR 0130).
  useRoom(bar, "--counters-paper-room", onPaper);
  useBarThrough(bar);
  return (
    <>
      <header className="counters" ref={bar}>
        {props.ids.map((id) => (
          <Counter
            key={id === "sugar" ? `${id}-${String(props.fullFlash)}` : id}
            id={id}
            props={props}
            onOpen={setOpen}
          />
        ))}
        {props.energy && <EnergyCounter state={props.state} lang={props.lang} t={props.t} />}
        {attack !== null && (
          <AttackBand
            at={attack}
            now={props.state.now}
            lang={props.lang}
            t={props.t}
            onOpen={() => {
              openAttack(props.state, () => {
                setOpened(attack);
              });
            }}
          />
        )}
      </header>
      {attack !== null && (
        <div className="alarm is-attack" data-testid="alarm" aria-hidden="true" />
      )}
      {attack !== null && opened === attack && (
        <AttackSheet
          at={attack}
          now={props.state.now}
          who={incomingRaid(props.state)?.name ?? null}
          lang={props.lang}
          t={props.t}
          onClose={() => {
            setOpened(null);
          }}
        />
      )}
      {open !== null && (
        <ResourceSheet
          state={props.state}
          lang={props.lang}
          id={open}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </>
  );
}
