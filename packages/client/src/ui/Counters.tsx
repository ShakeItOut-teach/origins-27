import { incomingRaid, isFull, nextEnergyIn, totalPower } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { ResourceId, TextKey } from "@o27/data";
import { openAttack } from "../game/attack";
import { useBarThrough } from "../game/barThrough";
import { formatEnergy } from "../game/energyText";
import { noteGesture } from "../game/gestures";
import { HOMES } from "../game/tabs";
import { useRoom } from "../game/useRoom";
import { fillText, formatAmount, formatCount, formatDuration } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { ResourceSheet } from "./ResourceSheet";
import { AttackBand, AttackSheet } from "./AttackBand";
import { useRef, useState } from "react";
import { usePurse } from "./usePurse";
import type { PurseWays } from "./usePurse";
import "./Counters.css";

type Translate = (key: TextKey) => string;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly t: Translate;
  readonly ids: readonly ResourceId[];
  readonly energy: boolean;
  /** Le classement est ouvert : la puissance se lit dans l'en-tête quand il y a la place. */
  readonly power: boolean;
  /** Change à chaque toucher sur une réserve pleine : la pastille du sucre tremble. */
  readonly fullFlash: number;
  /** L'heure de l'attaque annoncée (ADR 0102) : la bande se pose sous les ressources. */
  readonly attack: number | null;
  readonly purse: PurseWays;
}

/**
 * La pastille d'une ressource (ADR 0138) : son signe au trait, le nombre. Pleine, elle le dit d'un
 * mot, en corail. Elle se touche : sa fiche dit d'où vient la ressource, ce que la réserve garde au
 * plus et ce qu'elle gagne par minute (ADR 0098).
 */
export function Counter(p: {
  readonly id: ResourceId;
  readonly props: Props;
  readonly onOpen: (id: ResourceId) => void;
}) {
  const { id, props } = p;
  const { state, lang, t } = props;
  const full = isFull(state, id);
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
      <span className="counter-label">{t(`resource.${id}`)}</span>
      {full && <span className="counter-full">{t("counter.full")}</span>}
    </button>
  );
}

/** L'énergie : « 7/10 », et le temps avant la suivante quand il y a la place. */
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
  const room = state.energy > BALANCE.energy.max ? 4 : 3;
  return (
    <div className="counter counter-energy" data-testid="counter-energy">
      <EnergyIcon />
      <span className="counter-value">
        {formatEnergy(state.energy, lang).padStart(room, "\u00A0")}
        <small>{fillText(t("counter.of"), { n: formatEnergy(BALANCE.energy.max, lang) })}</small>
      </span>
      <span className="counter-label">{t("label.energy")}</span>
      {next !== null && state.energy < BALANCE.energy.max && (
        <span className="counter-next" data-testid="energy-next">
          {fillText(t("counter.energyNext"), {
            n: formatEnergy(1, lang),
            t: formatDuration(next, lang),
          })}
        </span>
      )}
    </div>
  );
}

/**
 * L'en-tête, épinglé en haut de l'écran (ADR 0085, ADR 0138) : sous la ligne de la zone et des
 * boutons, les pastilles des ressources, puis l'énergie et la puissance. Sa hauteur écarte la page
 * (`--counters-room`). La barre ne se touche pas : le doigt passe au travers (ADR 0091), et chaque
 * toucher qui la traverse est compté. Seules les pastilles de ressource se touchent : elles ouvrent
 * leur fiche (retour du 13/12/2026).
 */
export function Counters(props: Props) {
  const bar = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<ResourceId | null>(null);
  // La fiche de l'attaque ouverte : celle de cette heure-là seulement, pas de la suivante.
  const [opened, setOpened] = useState<number | null>(null);
  const attack = props.attack;
  const purse = usePurse(props.state, props.lang, props.purse);
  const overMap = props.purse.place.rubric === HOMES.map;
  useRoom(bar, "--counters-room");
  useBarThrough(bar);
  return (
    <>
      <header className={`counters${overMap ? " is-over-map" : ""}`} ref={bar}>
        {props.ids.map((id) => (
          <Counter
            key={id === "sugar" ? `${id}-${String(props.fullFlash)}` : id}
            id={id}
            props={props}
            onOpen={setOpen}
          />
        ))}
        {props.energy && <EnergyCounter state={props.state} lang={props.lang} t={props.t} />}
        {props.power && (
          <div className="counter counter-power" data-testid="counter-power">
            <LineIcon name="power" size={20} />
            <span className="counter-value">
              {formatCount(totalPower(props.state), props.lang)}
            </span>
            <span className="counter-label">{props.t("ranking.power")}</span>
          </div>
        )}
        {purse.tongue}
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
      {purse.sheets}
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
