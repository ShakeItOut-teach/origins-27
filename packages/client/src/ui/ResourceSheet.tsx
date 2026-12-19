import { isFull } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId, ResourceId, TextKey } from "@o27/data";
import { fillText } from "../game/researchTree";
import { resourceFacts } from "../game/resourceFacts";
import { startReserveLine } from "../game/startReserve";
import { formatAmount, formatPerMinute, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";
import "./ResourceSheet.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: ResourceId;
  readonly onClose: () => void;
}

/** Une liste d'organites, chacun avec son niveau. */
function Organelles(props: {
  readonly title: string;
  readonly ids: readonly OrganelleId[];
  readonly state: PlayerState;
  readonly t: (key: TextKey) => string;
  readonly testId: string;
}) {
  const { ids, state, t } = props;
  if (ids.length === 0) return null;
  return (
    <section className="resource-part" data-testid={props.testId}>
      <h3>{props.title}</h3>
      <ul>
        {ids.map((id) => (
          <li key={id}>
            {fillText(t("resource.sheet.level"), {
              o: t(`organelle.${id}.name`),
              n: String(state.organelles[id]),
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * La fiche d'une ressource, quand on touche son compteur (retour du 13/12/2026) : ce qu'on a et
 * ce que la réserve peut garder, le gain par minute, ce qui en donne plus, ce qui agrandit la
 * réserve, et où en trouver.
 */
export function ResourceSheet({ state, lang, id, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const facts = resourceFacts(state, id);
  const full = isFull(state, id);
  const reserve = startReserveLine(state, id, lang);
  return (
    <SheetFrame
      title={t(`resource.${id}`)}
      testId="resource-sheet"
      veilClass="resource-veil"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="resource-stock" data-testid="resource-stock">
        <ResourceIcon id={id} />
        <strong>{formatAmount(facts.amount, lang)}</strong>
        <span>{fillText(t("counter.of"), { n: formatAmount(facts.cap, lang) })}</span>
      </p>
      <p className="sheet-role">
        {fillText(t("resource.sheet.cap"), { n: formatAmount(facts.cap, lang) })}
      </p>
      {reserve !== null && (
        <p className="sheet-role" data-testid="resource-start-reserve">
          {reserve}
        </p>
      )}
      {facts.rate !== 0 && (
        <p className="sheet-role" data-testid="resource-rate">
          {fillText(t(facts.rate > 0 ? "counter.rate.gain" : "counter.rate.loss"), {
            n: formatPerMinute(Math.abs(facts.rate) * 60_000, lang),
          })}
        </p>
      )}
      {full && (
        <p className="resource-full" data-testid="resource-full">
          {t("resource.sheet.full")}
        </p>
      )}
      <Organelles
        title={t("resource.sheet.more")}
        ids={facts.makers}
        state={state}
        t={t}
        testId="resource-makers"
      />
      <Organelles
        title={t("resource.sheet.keep")}
        ids={facts.keepers}
        state={state}
        t={t}
        testId="resource-keepers"
      />
      {facts.ways.length > 0 && (
        <section className="resource-part" data-testid="resource-ways">
          <h3>{t("resource.sheet.where")}</h3>
          <ul>
            {facts.ways.map((way) => (
              <li key={way}>{t(way)}</li>
            ))}
          </ul>
        </section>
      )}
    </SheetFrame>
  );
}
