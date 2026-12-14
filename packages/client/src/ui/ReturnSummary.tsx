import { MICRO } from "@o27/core";
import type { AbsenceSummary } from "@o27/core";
import { chapterNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import { returnView } from "../game/returnSummary";
import { formatAway, formatCount, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { ResourceIcon } from "./icons";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { ReturnTable } from "./ReturnTable";
import type { ReturnCell } from "./ReturnTable";
import "./ReturnSummary.css";

/** Un net d'au moins une unité prend la teinte du gain ou de la perte, en plus de son signe. */
function tone(net: number): Pick<ReturnCell, "tone"> {
  if (net >= MICRO) return { tone: "gain" };
  return net <= -MICRO ? { tone: "loss" } : {};
}

interface Props {
  readonly summary: AbsenceSummary;
  /** Le palier du joueur : rien d'une mécanique pas encore débloquée (règle F-03). */
  readonly tier: number;
  readonly lang: Lang;
  readonly onContinue: () => void;
}

/**
 * Le bilan du retour (demande du propriétaire du 11/12/2026), après les cartes de combat : les
 * ressources gagnées, perdues et le net, l'état des cellules filles, ce qui s'est passé.
 */
export function ReturnSummary({ summary, tier, lang, onContinue }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const view = returnView(summary, tier);
  const n = (value: number): string => formatCount(value, lang);
  const lines = [...view.losses, ...view.counts];
  return (
    <Dialog
      veilClassName="veil"
      className="note return-summary"
      testId="return-summary"
      close={{ label: t("action.continue"), onClose: onContinue }}
    >
      {(titleId) => (
        <>
          <h2 id={titleId}>{t("return.title")}</h2>
          <p className="return-summary-away" data-testid="return-away">
            {t("return.away").replace("{d}", formatAway(view.elapsedMs, lang))}
          </p>
          <ReturnTable
            head={[t("return.resources"), t("return.gained"), t("return.lost"), t("return.net")]}
            rows={view.resources.map((row) => ({
              id: row.id,
              testId: `return-resource-${row.id}`,
              name: (
                <>
                  <ResourceIcon id={row.id} />
                  {t(`resource.${row.id}`)}
                </>
              ),
              cells: [
                { text: formatSigned(row.gained, lang) },
                { text: formatSigned(-row.lost, lang) },
                { text: formatSigned(row.net, lang), ...tone(row.net) },
              ],
            }))}
          />
          {view.troops.length > 0 && (
            <ReturnTable
              head={[t("return.troops"), t("return.home"), t("return.out"), t("return.fell")]}
              rows={view.troops.map((row) => ({
                id: row.id,
                testId: `return-troop-${row.id}`,
                name: t(`troop.${row.id}.name`),
                cells: [{ text: n(row.home) }, { text: n(row.away) }, { text: n(row.lost) }],
              }))}
            />
          )}
          <ul className="return-summary-events">
            {lines.map((line) => (
              <li key={line.id} className="return-summary-line" data-testid={`return-${line.id}`}>
                <span>{t(line.key)}</span>
                <span className="return-summary-number">{n(line.n)}</span>
              </li>
            ))}
            {view.built.map((done) => (
              <li key={done.organelle} data-testid={`return-built-${done.organelle}`}>
                <OrganelleGlyph id={done.organelle} />
                {t("return.built")
                  .replace("{name}", t(`organelle.${done.organelle}.name`))
                  .replace("{n}", String(done.level))}
              </li>
            ))}
            {view.tiers.map((reached) => (
              <li key={reached} data-testid={`return-tier-${String(reached)}`}>
                {t("return.tier").replace("{name}", t(chapterNameKey(reached)))}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="button"
            data-testid="return-continue"
            onClick={onContinue}
          >
            {t("action.continue")}
          </button>
        </>
      )}
    </Dialog>
  );
}
