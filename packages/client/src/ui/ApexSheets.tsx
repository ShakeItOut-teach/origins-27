import { MICRO, apexArrivals, apexLineage, museumPlate, seasonOver } from "@o27/core";
import type { MuseumPlate, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { useEffect, useId, useState } from "react";
import { apexFigureSrc } from "../game/apexFigure";
import { apexPath, tournamentNote } from "../game/apexRace";
import { noteGesture } from "../game/gestures";
import { reducedMotion } from "../game/motion";
import { NO_FILTER, filterPlates } from "../game/museumFilter";
import { formatAmount, formatCountdown, formatOrdinal, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexDeparture } from "./ApexRace";
import { ResourceIcon } from "./icons";
import { MissingBuildings } from "./MissingBuildings";
import { MuseumFilterBar } from "./MuseumFilterBar";
import { PlateCard } from "./PlateCard";
import { SheetFrame } from "./SheetFrame";

const RULES = BALANCE.apex;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/**
 * La course à l'APEX : la lignée que les gènes dessinent, le rôle de la page, les organites encore
 * sous le niveau demandé, les récompenses, puis la jauge et la sortie des eaux, collées en bas de
 * l'écran (ADR 0085).
 */
export function ApexSheet(
  props: Props & {
    readonly onOrder: (order: Order) => boolean;
    /** Ouvre la fiche de la Vacuole, quand la réserve est trop petite pour le prix. */
    readonly onOpenStore: () => void;
  },
) {
  const { state, lang, onClose, onOrder, onOpenStore } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const lineage = apexLineage(state);
  const apex = state.apex;
  const listId = useId();
  let from = 1;
  const bands = RULES.rewards.map((band) => {
    const first = from;
    from = band.toPlace + 1;
    return { ...band, first };
  });
  return (
    <SheetFrame
      title={t("label.apex")}
      testId="apex-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <aside className="fossil apex-lineage" data-testid="apex-lineage" data-lineage={lineage}>
        <p className="gazette-kicker">{t("apex.lineage")}</p>
        {/* L'image de la lignée (ADR 0065). Le nom la décrit déjà. */}
        <img className="fossil-figure" src={apexFigureSrc(lineage)} alt="" loading="lazy" />
        <p>
          <strong>{t(`lineage.${lineage}.name`)}</strong>
        </p>
        <p>{t(`lineage.${lineage}.text`)}</p>
      </aside>
      {/*
       * La gravure d'abord, puis le rôle de la page : au téléphone, elle reste visible à l'ouverture
       * au-dessus du départ collé, même quand il nomme la zone et les organites qui manquent.
       */}
      <p className="sheet-role">{t("apex.text").replace("{n}", String(RULES.allBuildingsLevel))}</p>
      {/*
       * Le chemin (G-38) : chaque organite sous le niveau de l'APEX, un lien vers sa fiche. Sous
       * la gravure, que le téléphone montre ainsi dès l'ouverture, au-dessus du départ collé.
       */}
      {apex === null && (
        <MissingBuildings lang={lang} missing={apexPath(state).missing} columns id={listId} />
      )}
      <p className="sheet-level" data-testid="apex-arrived">
        {apexArrivals(state, state.now)} {t("apex.arrived")}
      </p>
      {apex !== null &&
        (apex.place === 0 ? (
          <p className="sheet-building" data-testid="apex-status">
            {t("apex.going")} · {formatCountdown(apex.endsAt - state.now, lang)}
          </p>
        ) : (
          <div className="apex-landed" data-testid="apex-status">
            <p className="gazette-headline">
              {t("apex.done")} · {t("apex.place").replace("{n}", formatOrdinal(apex.place, lang))}
            </p>
            <p className="sheet-level">{t("apex.inscribed")}</p>
          </div>
        ))}
      <p className="sheet-role" data-testid="apex-tournament">
        {t(tournamentNote(state))}
      </p>

      <h3 className="sheet-title">{t("apex.rewards")}</h3>
      <ul className="contest-bands" data-testid="apex-rewards">
        {bands.map((band) => (
          <li key={band.toPlace}>
            <strong>
              {band.first === band.toPlace
                ? t("apex.band").replace("{a}", String(band.first))
                : t("apex.bandTo")
                    .replace("{a}", String(band.first))
                    .replace("{b}", String(band.toPlace))}
            </strong>
            <span className="contest-loot">
              <span>{t("contest.boosts").replace("{n}", String(band.boosts))}</span>
              {(["sugar", "bricks", "proteins"] as const).map((id) => (
                <span key={id}>
                  <ResourceIcon id={id} />
                  {formatAmount(band[id] * MICRO, lang)}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {apex === null && (
        <ApexDeparture
          state={state}
          lang={lang}
          onOrder={onOrder}
          onOpenStore={onOpenStore}
          onMoreMissing={() => {
            showList(listId);
          }}
        />
      )}
    </SheetFrame>
  );
}

/**
 * « et n autres », touché dans le bloc collé : le geste est compté (règle C-17), la liste complète
 * monte juste sous la rangée des rubriques (ApexRace.css), et le clavier passe à son premier lien.
 */
function showList(id: string): void {
  noteGesture("missingMoreLink");
  const list = document.getElementById(id);
  if (list === null) return;
  list.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  list.querySelector("button")?.focus({ preventScroll: true });
}

const MUSEUM_KEY = "o27.museum";

/** Les planches gardées sur l'appareil : celles d'avant le serveur, et celles de l'essai. */
function localPlates(): MuseumPlate[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(MUSEUM_KEY) ?? "[]");
    return Array.isArray(raw) ? (raw as MuseumPlate[]) : [];
  } catch {
    return [];
  }
}

interface MuseumProps extends Props {
  /** Lit les planches gardées par le serveur ; absent quand le jeu tourne sans serveur. */
  readonly loadPlates: (() => Promise<MuseumPlate[]>) | null;
}

/**
 * Le Muséum : la planche de l'espèce telle qu'elle serait gardée aujourd'hui, et celles des
 * saisons finies. Le serveur les garde avec la partie : on les retrouve sur tout appareil.
 * Sans serveur, elles restent sur l'appareil.
 */
export function MuseumSheet({ state, lang, onClose, loadPlates }: MuseumProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const mine = museumPlate(state);
  const over = seasonOver(state, state.now);
  const [kept, setKept] = useState<MuseumPlate[]>(localPlates);
  const [remote, setRemote] = useState<MuseumPlate[]>([]);
  const [filter, setFilter] = useState(NO_FILTER);
  useEffect(() => {
    if (!over) return;
    const local = localPlates();
    if (local.some((plate) => plate.season === mine.season)) return;
    const next = [mine, ...local].slice(0, 20);
    window.localStorage.setItem(MUSEUM_KEY, JSON.stringify(next));
    setKept(next);
    // La planche n'entre qu'une fois, à la fin : seul le passage de la fin de saison compte.
  }, [over]);
  useEffect(() => {
    if (loadPlates === null) return;
    let alive = true;
    loadPlates().then(
      (found) => {
        if (alive) setRemote(found);
      },
      () => {
        // Pas de réponse : on montre ce que l'appareil a gardé.
      },
    );
    return () => {
      alive = false;
    };
  }, [loadPlates]);
  // Le serveur fait foi ; l'appareil complète. La saison en cours n'est pas une saison passée.
  const seasons = new Set(remote.map((plate) => plate.season));
  const plates = [...remote, ...kept.filter((plate) => !seasons.has(plate.season))]
    .filter((plate) => over || plate.season !== mine.season)
    .sort((one, other) => other.season - one.season);
  return (
    <SheetFrame
      title={t("label.museum")}
      testId="museum-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="sheet-role">{t("museum.text")}</p>
      {!over && (
        <>
          <h3 className="sheet-title">{t("museum.now")}</h3>
          <PlateCard plate={mine} lang={lang} />
        </>
      )}
      <h3 className="sheet-title">{t("museum.kept")}</h3>
      {plates.length === 0 && (
        <p className="sheet-building" data-testid="museum-none">
          {t("museum.none")}
        </p>
      )}
      <MuseumFilterBar
        plates={plates}
        filter={filter}
        lang={lang}
        onChange={(next) => {
          noteGesture("museumFilter");
          setFilter(next);
        }}
      />
      <MuseumPlates
        plates={filterPlates(plates, filter)}
        lang={lang}
        onReset={
          plates.length > 0
            ? () => {
                setFilter(NO_FILTER);
              }
            : null
        }
      />
    </SheetFrame>
  );
}

/**
 * Les planches retenues par le filtre ; aucune, et la phrase dit comment tout revoir (QV-17).
 * `onReset` est nul quand il n'y a aucune planche du tout : « Aucune saison terminée » le dit.
 */
function MuseumPlates({
  plates,
  lang,
  onReset,
}: {
  readonly plates: readonly MuseumPlate[];
  readonly lang: Lang;
  readonly onReset: (() => void) | null;
}) {
  if (plates.length === 0 && onReset !== null) {
    return (
      <div className="sheet-building" data-testid="museum-filter-none">
        <p>{translate(lang, "museum.filterNone")}</p>
        <button type="button" className="link-button" onClick={onReset}>
          {translate(lang, "museum.filterReset")}
        </button>
      </div>
    );
  }
  return plates.map((plate) => <PlateCard key={plate.season} plate={plate} lang={lang} />);
}
