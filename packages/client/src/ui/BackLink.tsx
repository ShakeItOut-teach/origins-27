import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import { GoMark } from "./GoMark";
import "./BackLink.css";

export function BackLink(props: {
  readonly lang: Lang;
  readonly testId: string;
  readonly onBack: () => void;
}) {
  useBackKey(props.onBack);
  return (
    <button
      type="button"
      className="link-button back-link"
      data-testid={props.testId}
      onClick={props.onBack}
    >
      <GoMark to="previous" />
      {translate(props.lang, "menu.back")}
    </button>
  );
}
