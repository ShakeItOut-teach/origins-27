import type { TextKey } from "@o27/data";
import { doorsByTab, waitingLabel } from "../game/tabs";
import type { Rubric, TabsContext, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PageHead } from "./PageHead";
import { WaitBadge } from "./WaitBadge";
import "./MoreDoors.css";

interface Props {
  readonly lang: Lang;
  readonly context: TabsContext;
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  readonly onOpen: (rubric: Rubric) => void;
}

/**
 * La page d'arrivée de Plus (ADR 0138) : une porte par rubrique qui n'est pas la page d'arrivée
 * de son onglet, rangées sous le nom de cet onglet. Une ligne de texte par porte, sans icône ;
 * ce qui attend derrière se lit sur sa pastille, et à voix haute.
 */
export function MoreDoors({ lang, context, waiting, onOpen }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <section className="doors" data-testid="more-doors">
      <PageHead title={t("rub.hub")} />
      {doorsByTab(context).map(({ title, rubrics }) => (
        <div key={title} className="doors-group">
          <h2 className="doors-title">{t(title)}</h2>
          <ul className="doors-list">
            {rubrics.map((rubric) => {
              const item = { id: rubric, name: t(`rub.${rubric}`), wait: waiting[rubric] };
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="doors-door"
                    aria-label={waitingLabel(lang, item.name, item.wait)}
                    data-testid={`rubric-${item.id}`}
                    onClick={() => {
                      onOpen(item.id);
                    }}
                  >
                    <span className="doors-name">{item.name}</span>
                    <WaitBadge waiting={item.wait} on="rubric" />
                    <LineIcon name="next" size={20} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
