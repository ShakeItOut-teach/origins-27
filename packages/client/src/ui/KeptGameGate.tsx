import { useState, useSyncExternalStore } from "react";
import type { ComponentProps } from "react";
import type { KeptDesk } from "../game/keptDesk";
import { useAnnounce } from "../game/screenBusy";
import type { Lang } from "../game/text";
import { KeptGameSheet } from "./OnDemandViews";

export function KeptGameInTurn(props: ComponentProps<typeof KeptGameSheet>) {
  const [phase] = useAnnounce("due");
  return phase === "shown" ? <KeptGameSheet {...props} /> : null;
}

export function KeptGameNews({ desk, lang }: { readonly desk: KeptDesk; readonly lang: Lang }) {
  const { games } = desk;
  const [missed, setMissed] = useState(false);
  const game = useSyncExternalStore(games.subscribe, games.list).find(({ told }) => !told);
  if (game === undefined || missed) return null;
  return (
    <KeptGameInTurn
      {...{ desk, game, lang, onClose: games.seen }}
      onMissed={() => {
        setMissed(true);
      }}
    />
  );
}

export function KeptGameGate(props: { readonly desk: KeptDesk | null; readonly lang: Lang }) {
  const { desk, lang } = props;
  return desk === null ? null : <KeptGameNews {...{ desk, lang }} />;
}
