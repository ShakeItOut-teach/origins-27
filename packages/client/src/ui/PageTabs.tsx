import { waitingLabel } from "../game/tabs";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { WaitBadge } from "./WaitBadge";
import "./PageTabs.css";

interface Props {
  readonly lang: Lang;
  readonly label: string;
  readonly pages: readonly Rubric[];
  readonly current: Rubric;
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  readonly onPick: (rubric: Rubric) => void;
}

export function PageTabs({ lang, label, pages, current, waiting, onPick }: Props) {
  return (
    <div className="page-tabs" role="tablist" aria-label={label} data-testid="page-tabs">
      {pages.map((page) => {
        const name = translate(lang, `rub.${page}`);
        return (
          <button
            key={page}
            type="button"
            role="tab"
            aria-selected={page === current}
            aria-label={waitingLabel(lang, name, waiting[page])}
            className={`page-tab${page === current ? " is-on" : ""}`}
            data-testid={`rubric-${page}`}
            data-page-tab=""
            onClick={() => {
              onPick(page);
            }}
          >
            <span aria-hidden="true">{name}</span>
            <WaitBadge waiting={waiting[page]} on="page" />
          </button>
        );
      })}
    </div>
  );
}
