import type { MuseumPlate } from "@o27/core";
import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

/** Une planche du Muséum : la figure de la lignée, le nom de l'espèce, son rang et son histoire. */
export function PlateCard({ plate, lang }: { readonly plate: MuseumPlate; readonly lang: Lang }) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <aside className="fossil" data-testid="museum-plate">
      {plate.lineage !== "" && (
        <img
          className="fossil-figure"
          src={`/planches/${plate.lineage}.svg`}
          alt=""
          loading="lazy"
        />
      )}
      <p className="species-name">{plate.name}</p>
      <p>
        {t("species.rank").replace("{n}", String(plate.rank)).replace("{total}", String(plate.of))}{" "}
        · {t(`league.${String(plate.league)}.name` as TextKey)}
      </p>
      <p>
        {t("species.cousin")} : {t(`fossil.${plate.cousin}.name` as TextKey)}
      </p>
      <p>
        {plate.lineage === ""
          ? t("museum.aquatic")
          : `${t(`lineage.${plate.lineage}.name` as TextKey)} · ${t("apex.place").replace("{n}", String(plate.place))}`}
      </p>
      {plate.crisis !== "" && (
        <p>{t("museum.survivor").replace("{name}", t(`crisis.${plate.crisis}.name` as TextKey))}</p>
      )}
    </aside>
  );
}
