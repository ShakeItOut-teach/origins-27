import { useId } from "react";
import type { ReactNode } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { SheetFrame } from "./SheetFrame";
import "./Passage.css";

export function PassageFrame(props: {
  readonly lang: Lang;
  readonly title: string;
  readonly testId: string;
  readonly onClose: (() => void) | null;
  readonly children: ReactNode;
}) {
  const { lang, title, testId, onClose, children } = props;
  const titleId = useId();
  if (onClose === null)
    return (
      <main className="passage-page" aria-labelledby={titleId} data-testid={testId}>
        <div className="passage-body">
          <h1 id={titleId}>{title}</h1>
          {children}
        </div>
      </main>
    );
  return (
    <SheetFrame
      title={title}
      testId={testId}
      closeLabel={translate(lang, "action.close")}
      onClose={onClose}
    >
      {children}
    </SheetFrame>
  );
}
