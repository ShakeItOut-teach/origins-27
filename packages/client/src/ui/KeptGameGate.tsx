import { useSyncExternalStore } from "react";
import type { KeptDesk } from "../game/keptDesk";
import type { Lang } from "../game/text";
import { KeptGameSheet } from "./OnDemandViews";

export function KeptGameNews({ desk, lang }: { readonly desk: KeptDesk; readonly lang: Lang }) {
  const { games } = desk;
  const game = useSyncExternalStore(games.subscribe, games.list).find(({ told }) => !told);
  if (game === undefined) return null;
  return <KeptGameSheet {...{ desk, game, lang }} onClose={games.seen} />;
}

export function KeptGameGate(props: { readonly desk: KeptDesk | null; readonly lang: Lang }) {
  const { desk, lang } = props;
  return desk === null ? null : <KeptGameNews {...{ desk, lang }} />;
}
