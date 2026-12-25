import { useEffect, useState } from "react";
import { refusedGap } from "../game/portraitChoice";
import type { PortraitPart } from "../game/portraitChoice";
import type { Lang } from "../game/text";
import { PortraitCompose } from "./PortraitCompose";
import type { ProfilePlay, Told } from "./PortraitCompose";
import "./ProfileTab.css";

interface Props extends ProfilePlay {
  readonly lang: Lang;
  readonly hidden: boolean;
}

export function ProfileTab({ lang, store, onGo, hidden }: Props) {
  const [part, setPart] = useState<PortraitPart>("figure");
  const [told, setTold] = useState<Told>(null);
  useEffect(
    () =>
      store.onRefused((order) => {
        const gap = refusedGap(store.getState(), order);
        if (gap !== null) setTold(gap);
      }),
    [store],
  );
  if (hidden) return null;
  return (
    <PortraitCompose
      {...{ lang, store, onGo, part, told }}
      onTold={setTold}
      onPart={(next) => {
        setPart(next);
        setTold(null);
      }}
    />
  );
}
