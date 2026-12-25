import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { translate } from "../game/text";
import type { AccountFace } from "./AccountFace";
import { GlyphButton } from "./GlyphButton";
import { OnDemand } from "./OnDemand";
import { ScreenGlyph } from "./ScreenGlyph";

const accountFace = createPart(() => import("./AccountFace").then((module) => module.AccountFace));

export function AccountButton(
  props: ComponentProps<typeof AccountFace> & { readonly onOpen: () => void },
) {
  const { store, lang, onOpen } = props;
  return (
    <GlyphButton
      name={translate(lang, "account.open")}
      className="account-open"
      testId="account-open"
      onClick={onOpen}
    >
      <OnDemand
        part={accountFace}
        props={{ store, lang }}
        still={() => <ScreenGlyph id="account" />}
      />
    </GlyphButton>
  );
}
