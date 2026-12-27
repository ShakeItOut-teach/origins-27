import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { waitingLabel } from "../game/tabs";
import { translate } from "../game/text";
import { isVisible } from "../game/unlock";
import { useFriendWaiting } from "../game/useFriendWaiting";
import type { FriendCounts } from "../game/useFriendWaiting";
import type { AccountFace } from "./AccountFace";
import { GlyphButton } from "./GlyphButton";
import { OnDemand } from "./OnDemand";
import { ScreenGlyph } from "./ScreenGlyph";
import { WaitBadge } from "./WaitBadge";

const accountFace = createPart(() => import("./AccountFace").then((module) => module.AccountFace));

export function AccountButton(
  props: ComponentProps<typeof AccountFace> & {
    readonly store: FriendCounts;
    readonly onOpen: () => void;
  },
) {
  const { store, lang, onOpen } = props;
  const friends = useFriendWaiting(store);
  const waiting = isVisible("friends", store.getState().tier) ? friends : undefined;
  const name = translate(lang, "account.open");
  return (
    <GlyphButton
      name={name}
      voice={waitingLabel(lang, name, waiting)}
      className="account-open"
      testId="account-open"
      onClick={onOpen}
    >
      <OnDemand
        part={accountFace}
        props={{ store, lang }}
        still={() => <ScreenGlyph id="account" />}
      />
      <WaitBadge waiting={waiting} on="page" testId="account-waits" />
    </GlyphButton>
  );
}
