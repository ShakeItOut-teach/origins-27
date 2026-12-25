import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { translate } from "../game/text";
import type { AccountFace } from "./AccountFace";
import { useNameBubble } from "./NameBubble";
import { OnDemand } from "./OnDemand";
import { ScreenGlyph } from "./ScreenGlyph";

const accountFace = createPart(() => import("./AccountFace").then((module) => module.AccountFace));

export function AccountButton(
  props: ComponentProps<typeof AccountFace> & { readonly onOpen: () => void },
) {
  const { store, lang, onOpen } = props;
  const { bind, bubble } = useNameBubble();
  const name = translate(lang, "account.open");
  return (
    <>
      <button
        type="button"
        className="account-open"
        aria-label={name}
        data-testid="account-open"
        onClick={onOpen}
        {...bind(name)}
      >
        <OnDemand
          part={accountFace}
          props={{ store, lang }}
          still={() => <ScreenGlyph id="account" />}
        />
      </button>
      {bubble}
    </>
  );
}
