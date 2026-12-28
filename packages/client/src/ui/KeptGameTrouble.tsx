import type { LinkTextKey } from "@o27/data";
import type { ReopeningView } from "../game/useReopening";

export function KeptGameTrouble(props: {
  readonly view: ReopeningView;
  readonly t: (key: LinkTextKey) => string;
}) {
  const { view, t } = props;
  if (view !== "failed" && view !== "full") return null;
  return (
    <p className="account-error" role="alert">
      {t(view === "full" ? "link.kept.full" : "link.failed.text")}
    </p>
  );
}
