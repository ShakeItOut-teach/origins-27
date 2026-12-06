import type { GuideStep, GuideTarget, TextKey } from "@o27/data";
import { guideSteps, guideText } from "../game/guide";
import { SheetFrame } from "./SheetFrame";

type Translate = (key: TextKey) => string;

function title(t: Translate, step: GuideStep): string {
  return t(`guide.${step.id}.title` as TextKey);
}

function body(t: Translate, step: GuideStep): string {
  return guideText(t(`guide.${step.id}.text` as TextKey), t);
}

/** « Le guide » : toutes les fiches déjà apparues, à relire quand on veut. */
export function GuideSheet(props: {
  readonly t: Translate;
  readonly tier: number;
  readonly onShow: (target: GuideTarget) => void;
  readonly onClose: () => void;
}) {
  const { t } = props;
  return (
    <SheetFrame
      title={t("guide.title")}
      testId="guide-sheet"
      closeLabel={t("action.close")}
      onClose={props.onClose}
    >
      <p className="sheet-role">{t("guide.text")}</p>
      <ol className="guide-list">
        {guideSteps(props.tier).map((step) => (
          <li key={step.id} data-testid="guide-entry">
            <h3>{title(t, step)}</h3>
            <p>{body(t, step)}</p>
            {step.go !== null && (
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  if (step.go !== null) props.onShow(step.go);
                }}
              >
                {t("guide.show")} →
              </button>
            )}
          </li>
        ))}
      </ol>
    </SheetFrame>
  );
}
