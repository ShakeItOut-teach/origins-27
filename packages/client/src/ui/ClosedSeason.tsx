/**
 * L'écran de fermeture (R-139, tâche A5 ; spécification fin de saison, parties 4.3 et 7) : à la
 * fermeture, il prend la place du jeu. Plus aucun bouton d'action : la cellule figée, la planche,
 * les rangs du joueur et le podium de la saison. Tant que le podium se compte, il le dit et le
 * redemande ; il n'invente aucun chiffre provisoire.
 */
import { museumPlate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, SEASON_CLOSING, zoneNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { ComponentProps, ReactNode } from "react";
import { useEffect, useState } from "react";
import type { ClosedSpecies, PodiumMine, PodiumReply, SeasonPodium } from "../game/podium";
import { choicesLine, podiumPending } from "../game/season-close";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CellCanvas } from "./OnDemandViews";
import { PlateCard } from "./PlateCard";
import "./ClosedSeason.css";

type Text = (key: TextKey) => string;

/** Ce que l'écran sait du podium : rien encore, pas de serveur, ou la dernière réponse. */
type PodiumView =
  { readonly kind: "waiting" | "offline" } | { readonly kind: "read"; readonly reply: PodiumReply };

/** Le podium, redemandé à intervalle régulier tant qu'il se compte. */
function usePodium(load: (() => Promise<PodiumReply | null>) | null): PodiumView {
  const [view, setView] = useState<PodiumView>({ kind: load === null ? "offline" : "waiting" });
  useEffect(() => {
    if (load === null) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ask = (): void => {
      void load().then((reply) => {
        if (!alive) return;
        if (reply !== null) setView({ kind: "read", reply });
        if (podiumPending(reply)) timer = setTimeout(ask, SEASON_CLOSING.podiumPollSeconds * 1000);
      });
    };
    ask();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [load]);
  return view;
}

/** Une espèce sur le podium : son nom, son monde, sa bannière, sa figure et ses choix. */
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
  readonly place: string;
}) {
  return (
    <li className="closing-species" data-testid="closing-species">
      {species.landed && species.lineage !== null && (
        <img
          className="fossil-figure"
          src={`/planches/${species.lineage}.svg`}
          alt=""
          loading="lazy"
        />
      )}
      <p className="closing-place">{place}</p>
      <p className="species-name">{species.name}</p>
      <p>
        {t("closing.world").replace("{n}", String(world))}
        {species.banner !== null && ` · ${t(`banner.${species.banner}.name`)}`}
      </p>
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
      <p>
        <small>
          {t(zoneNameKey(species.zone))} ·{" "}
          {t("closing.nucleus").replace("{n}", String(species.nucleus))}
          {species.landedDay !== null &&
            ` · ${t("closing.landedDay").replace("{n}", String(species.landedDay))}`}
        </small>
      </p>
    </li>
  );
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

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
  const none = <p className="sheet-building">{t("closing.none")}</p>;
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
            place={ROMAN[index] ?? String(index + 1)}
          />
        ))}
      </ol>
      <h3 className="sheet-title">{t("closing.banners")}</h3>
      {podium.banners.length === 0 && none}
      <ol className="stat-list" data-testid="closing-banners">
        {podium.banners.map((banner) => (
          <li key={`${banner.banner}:${String(banner.world)}`}>
            <span>{t(`banner.${banner.banner}.name`)}</span>
            <strong>{t("closing.world").replace("{n}", String(banner.world))}</strong>
            <small>
              {t("closing.humans").replace("{n}", String(banner.humans))}
              {banner.lineage !== null && ` · ${t(`lineage.${banner.lineage}.name`)}`}
            </small>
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
            place={`${t(`lineage.${apex.lineage}.name`)} · ${t("closing.kills").replace("{n}", String(apex.species.kills))}`}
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

/** Les rangs du joueur : chacun dit qu'il se compte tant qu'il n'est pas écrit. */
function Ranks({ t, mine }: { readonly t: Text; readonly mine: PodiumMine | null }) {
  if (mine === null) return <p className="sheet-building">{t("closing.notFrozen")}</p>;
  return (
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
  );
}

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly scene: ComponentProps<typeof CellCanvas>["scene"];
  /** Les boutons du haut qui restent : la langue, les mots du jeu, le compte. */
  readonly top: ReactNode;
  /** Lit le podium ; absent quand le jeu tourne sans serveur. */
  readonly loadPodium: (() => Promise<PodiumReply | null>) | null;
}

export function ClosedSeason({ state, lang, scene, top, loadPodium }: Props) {
  const t: Text = (key) => translate(lang, key);
  const view = usePodium(loadPodium);
  const reply = view.kind === "read" ? view.reply : null;
  return (
    <main className="page page-closed" data-tier={state.tier} data-testid="closing">
      {top}
      <section className="lens">
        <CellCanvas scene={scene} label={t("label.cell")} onTap={() => undefined} lang={lang} />
      </section>
      <section className="closing">
        <h2 className="closing-title">{t("closing.title")}</h2>
        <p className="sheet-role">{t("closing.text")}</p>
        <h3 className="sheet-title">{t("closing.plate")}</h3>
        <PlateCard plate={museumPlate(state)} lang={lang} />
        <h3 className="sheet-title">{t("closing.ranks")}</h3>
        {view.kind === "offline" ? (
          <p className="sheet-building">{t("closing.offline")}</p>
        ) : (
          <Ranks t={t} mine={reply?.mine ?? null} />
        )}
        <h3 className="sheet-title">{t("closing.podium")}</h3>
        {view.kind === "offline" ? (
          <p className="sheet-building">{t("closing.offline")}</p>
        ) : reply?.podium === null || reply === null ? (
          <p className="sheet-building" data-testid="closing-counting">
            {t("closing.counting")}
          </p>
        ) : (
          <Podium t={t} lang={lang} podium={reply.podium} />
        )}
      </section>
    </main>
  );
}
