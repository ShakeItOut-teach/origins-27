import { useEffect, useState, useSyncExternalStore } from "react";
import type { Community } from "../game/community";
import { nameText } from "../game/naming";
import type { NameStore } from "../game/naming";
import { refusedGap } from "../game/portraitChoice";
import type { PortraitPart } from "../game/portraitChoice";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useNaming } from "../game/useNaming";
import { NameForm } from "./NameForm";
import { PortraitCompose } from "./PortraitCompose";
import type { ProfilePlay, Told } from "./PortraitCompose";
import { Voice } from "./Voice";
import "./ProfileTab.css";

export interface NamePlay {
  readonly store: NameStore;
}

interface Props extends ProfilePlay {
  readonly store: ProfilePlay["store"] & NameStore;
  readonly lang: Lang;
  readonly hidden: boolean;
  readonly community: Pick<Community, "playerName"> | null;
}

export function ProfileTab({ lang, store, onGo, hidden, community }: Props) {
  const [part, setPart] = useState<PortraitPart>("figure");
  const [told, setTold] = useState<Told>(null);
  const isNamed = (): boolean => isVisible("friends", store.getState().tier);
  const isOpen = useSyncExternalStore(store.subscribe, isNamed, isNamed);
  const naming = useNaming({
    ask: community?.playerName ?? null,
    ...{ store, isOpen, isHidden: hidden },
  });
  useEffect(
    () =>
      store.onRefused("choosePortrait", (order) => {
        const gap = refusedGap(store.getState(), order);
        if (gap !== null) setTold(gap);
      }),
    [store],
  );
  const isAnswered =
    naming !== null && (naming.isChanged || (naming.sent?.refusal ?? null) !== null);
  useEffect(() => {
    if (isAnswered) setTold(null);
  }, [isAnswered]);
  if (hidden) return null;
  if (naming !== null && naming.writing !== null) {
    const { writing } = naming;
    return <NameForm {...{ lang, naming, writing }} now={store.getState().now} />;
  }
  return (
    <>
      {naming?.isChanged === true && <Voice>{nameText(lang, "name.changed")}</Voice>}
      <PortraitCompose
        {...{ lang, store, onGo, part, told, naming }}
        onTold={setTold}
        onPart={(next) => {
          setPart(next);
          setTold(null);
        }}
      />
    </>
  );
}
