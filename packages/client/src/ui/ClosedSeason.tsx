/**
 * L'écran de fermeture (R-139, tâche A5 ; spécification fin de saison, parties 4.4 et 7) : à la
 * fermeture, il prend la place du jeu. Plus aucun bouton d'action : la cellule figée, la planche,
 * le podium de la saison, la place du joueur et la discussion de son alliance. Tant que le
 * podium se compte, il le dit et le redemande ; une panne se dit aussi. Aucun chiffre provisoire.
 */
import { museumPlate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { ComponentProps, ReactNode } from "react";
import { useEffect, useState } from "react";
import type { ClosedSpecies, PodiumMine, SeasonPodium } from "../game/podium";
import {
  PODIUM_START,
  mineNote,
  podiumNote,
  podiumOffsetSeconds,
  pollPodium,
} from "../game/podium-poll";
import type { PodiumPoll, PodiumView } from "../game/podium-poll";
import { apexFigureSrc } from "../game/apexFigure";
import { romanRank } from "../game/roman";
import {
  apexPlace,
  bannerLine,
  choicesLine,
  frozenLevels,
  levelTag,
  organelleLevel,
  speciesDetails,
  worldLine,
} from "../game/season-close";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { SLOT_POSITION } from "../cell/slots";
import type { TournamentReply } from "../game/tournament";
import { CellCanvas, TournamentSection } from "./OnDemandViews";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { PlateCard } from "./PlateCard";
import "./ClosedSeason.css";

type Text = (key: TextKey) => string;

/** Le podium, redemandé tant qu'il se compte (`game/podium-poll.ts`). */
function usePodium(load: PodiumPoll["load"] | null, seed: number): PodiumView {
  const [view, setView] = useState<PodiumView>(PODIUM_START);
  useEffect(() => {
    if (load === null) return;
    return pollPodium({
      load,
      onView: setView,
      offsetSeconds: podiumOffsetSeconds(seed),
      network: window,
    });
  }, [load, seed]);
  return view;
}

/**
 * Les niveaux de la cellule figée (charte : « Les niveaux se voient »), aux places des
 * emplacements du jeu ; des étiquettes à lire, pas des boutons.
 */
function FrozenLevels({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  return frozenLevels(state).map((id) => (
    <span
      key={id}
      className={`slot is-built is-still${id === "nucleus" ? " is-core" : ""}`}
      style={SLOT_POSITION[id]}
      role="img"
      aria-label={organelleLevel(id, state.organelles[id], lang)}
      data-testid={`closed-level-${id}`}
    >
      <OrganelleGlyph id={id} />
      <span className="slot-level" aria-hidden="true">
        {levelTag(id, state.organelles[id], lang)}
      </span>
    </span>
  ));
}

/** Une espèce : sa place, son nom, son monde, sa bannière, sa figure et ses choix réalisés. */
function Species({
  t,
  lang,
  species,
  world,
  place,
}: {
  readonly t: Text;
  readonly lang: Lang;
  readonly species: ClosedSpecies;
  readonly world: number;
  /** Sa place sur le podium ; vide pour la ligne du joueur, que ses rangs disent déjà. */
  readonly place: string;
}) {
  return (
    <li className="closing-line" data-testid="closing-species">
      {species.landed && species.lineage !== null && (
        <img className="fossil-figure" src={apexFigureSrc(species.lineage)} alt="" loading="lazy" />
      )}
      {place !== "" && <p className="closing-place">{place}</p>}
      <p className="species-name closing-name">{species.name}</p>
      <p>{worldLine(world, species.banner, lang)}</p>
      <p className="closing-choices">{choicesLine(species, lang)}</p>
      {species.mutations.length > 0 && (
        <ul className="closing-mutations">
          {species.mutations.map((id) => (
            <li key={id}>
              {t(`mutation.${id}.name`)}{" "}
              <small>{t(`family.${BALANCE.mutations[id].family}.name`)}</small>
            </li>
          ))}
        </ul>
      )}
      <p className="closing-caption">{speciesDetails(species, lang)}</p>
    </li>
  );
}

/** Le podium de la saison : les premiers, les alliances, les premiers de catégorie, les APEX. */
function Podium({
  t,
  lang,
  podium,
}: {
  readonly t: Text;
  readonly lang: Lang;
  readonly podium: SeasonPodium;
}) {
  const none = <p className="closing-note">{t("closing.none")}</p>;
  return (
    <section className="closing-podium" data-testid="closing-podium">
      <h3 className="sheet-title">{t("closing.players")}</h3>
      {podium.players.length === 0 && none}
      <ol className="closing-list">
        {podium.players.map((player, index) => (
          <Species
            key={index}
            t={t}
            lang={lang}
            species={player.species}
            world={player.world}
            place={romanRank(index)}
          />
        ))}
      </ol>
      <h3 className="sheet-title">{t("closing.banners")}</h3>
      {podium.banners.length === 0 && none}
      <ol className="closing-list" data-testid="closing-banners">
        {podium.banners.map((banner, index) => (
          <li key={`${banner.banner}:${String(banner.world)}`} className="closing-line">
            <p className="closing-place">{romanRank(index)}</p>
            <p className="species-name">{t(`banner.${banner.banner}.name`)}</p>
            <p className="closing-caption">{bannerLine(banner, lang)}</p>
          </li>
        ))}
      </ol>
      <h3 className="sheet-title">{t("closing.firsts")}</h3>
      {podium.firsts.length === 0 && none}
      <ul className="closing-list">
        {podium.firsts.map((first) => (
          <Species
            key={first.ranking}
            t={t}
            lang={lang}
            species={first.species}
            world={first.world}
            place={t(`ranking.${first.ranking}`)}
          />
        ))}
      </ul>
      <h3 className="sheet-title">{t("closing.apex")}</h3>
      {podium.apex.length === 0 && none}
      <ul className="closing-list" data-testid="closing-apex">
        {podium.apex.map((apex) => (
          <Species
            key={apex.lineage}
            t={t}
            lang={lang}
            species={apex.species}
            world={apex.world}
            place={apexPlace(apex.lineage, apex.species.kills, lang)}
          />
        ))}
      </ul>
      {podium.lineages.length > 0 && (
        <>
          <h3 className="sheet-title">{t("closing.lineages")}</h3>
          <ul className="stat-list" data-testid="closing-lineages">
            {podium.lineages.map((line) => (
              <li key={line.lineage}>
                <span>{t(`lineage.${line.lineage}.name`)}</span>
                <strong>{line.count}</strong>
                <small />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** La place du joueur, en bas, toujours : ses deux rangs, puis son espèce et ses choix. */
function Mine({
  t,
  lang,
  mine,
}: {
  readonly t: Text;
  readonly lang: Lang;
  readonly mine: PodiumMine;
}) {
  return (
    <>
      <ul className="stat-list" data-testid="closing-ranks">
        <li>
          <span>
            {mine.worldRank === null
              ? t("closing.rankWorldCounting")
              : t("closing.rankWorld")
                  .replace("{n}", String(mine.worldRank))
                  .replace("{world}", String(mine.world))}
          </span>
        </li>
        <li>
          <span>
            {mine.seasonRank === null
              ? t("closing.rankSeasonCounting")
              : t("closing.rankSeason").replace("{n}", String(mine.seasonRank))}
          </span>
        </li>
      </ul>
      <ul className="closing-list">
        <Species t={t} lang={lang} species={mine.species} world={mine.world} place="" />
      </ul>
    </>
  );
}

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly scene: ComponentProps<typeof CellCanvas>["scene"];
  /** Les boutons du haut qui restent : la langue et le compte. */
  readonly top: ReactNode;
  /** Lit le podium ; absent quand le jeu tourne sans serveur. */
  readonly loadPodium: PodiumPoll["load"] | null;
  /** Lit le tournoi des APEX ; absent quand le jeu tourne sans serveur. */
  readonly loadTournament: (() => Promise<TournamentReply | null>) | null;
  /** La discussion de l'alliance, ouverte la semaine qui suit la fermeture ; absente sans alliance. */
  readonly chat: ReactNode;
}

export function ClosedSeason({ state, lang, scene, top, loadPodium, loadTournament, chat }: Props) {
  const t: Text = (key) => translate(lang, key);
  const view = usePodium(loadPodium, state.seed);
  const offline = loadPodium === null;
  const podiumWord = podiumNote(view, offline);
  const mineWord = mineNote(view, offline);
  const note = (key: TextKey) => (
    <p
      className={key === "closing.failed" ? "closing-note is-alert" : "closing-note"}
      data-testid={key === "closing.counting" ? "closing-counting" : undefined}
    >
      {t(key)}
    </p>
  );
  return (
    <main className="page page-closed" data-tier={state.tier} data-testid="closing">
      {top}
      <section className="lens">
        <CellCanvas scene={scene} label={t("label.cell")} lang={lang} />
        <FrozenLevels state={state} lang={lang} />
      </section>
      <section className="closing">
        <h2 className="closing-title">{t("closing.title")}</h2>
        <h3 className="sheet-title">{t("closing.plate")}</h3>
        <PlateCard plate={museumPlate(state)} lang={lang} />
        <h3 className="sheet-title">{t("closing.podium")}</h3>
        {podiumWord !== null && note(podiumWord)}
        {view.reply !== null && view.reply.podium !== null && (
          <Podium t={t} lang={lang} podium={view.reply.podium} />
        )}
        {/* Le Hall of Fame du tournoi s'ajoute à côté du podium, qui ne change pas (27B). */}
        <h3 className="sheet-title">{t("tournament.title")}</h3>
        <TournamentSection lang={lang} seed={state.seed} load={loadTournament} />
        <h3 className="sheet-title">{t("closing.mine")}</h3>
        {mineWord !== null && note(mineWord)}
        {view.reply !== null && view.reply.mine !== null && (
          <Mine t={t} lang={lang} mine={view.reply.mine} />
        )}
        {chat}
      </section>
    </main>
  );
}
