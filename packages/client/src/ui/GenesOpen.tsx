import { closeFirstRow } from "../game/geneWindow";
import { useAnnounce } from "../game/screenBusy";
import type { Lang } from "../game/text";
import { GenesOpenSheet } from "./OnDemandViews";

export function GenesOpen(props: {
  readonly lang: Lang;
  readonly season: number;
  readonly onGo: (tab: "evolve", rubric: "genes") => void;
}) {
  const { lang, season, onGo } = props;
  const [phase] = useAnnounce("due");
  if (phase !== "shown") return null;
  const close = (): void => {
    closeFirstRow(season);
  };
  return (
    <GenesOpenSheet
      lang={lang}
      onGo={() => {
        close();
        onGo("evolve", "genes");
      }}
      onClose={close}
    />
  );
}
