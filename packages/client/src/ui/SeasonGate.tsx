/**
 * La porte du jeu (R-139, tâche A5) : tant que la saison est ouverte, le jeu ; dès sa fermeture,
 * l'écran de fermeture prend sa place. Il ne garde que ce qui n'agit pas sur la partie : la
 * langue et le compte (pour lier un e-mail et garder sa planche).
 */
import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ComponentProps } from "react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { App } from "../App";
import { cellScene } from "../cell/scene";
import { seasonClosed } from "../game/season-close";
import { translate } from "../game/text";
import { AccountSheet } from "./AccountSheet";
import { ClosedSeason } from "./ClosedSeason";

type Props = ComponentProps<typeof App>;

export function SeasonGate(props: Props) {
  const state = useSyncExternalStore(props.store.subscribe, props.store.getState);
  return props.store.isReady() && seasonClosed(state) ? (
    <Closed {...props} state={state} />
  ) : (
    <App {...props} />
  );
}

function Closed({
  state,
  lang,
  onSwitchLang,
  account,
  community,
  installer,
  onAccountDeleted,
}: Props & { readonly state: PlayerState }) {
  const [accountOpen, setAccountOpen] = useState(false);
  // La partie est figée : la scène ne change plus.
  const scene = useMemo(() => cellScene(state, describeCreature(state)), [state]);
  const top = (
    <>
      <button
        type="button"
        className="lang"
        aria-label={translate(lang, "action.switchLanguage")}
        data-testid="lang"
        onClick={onSwitchLang}
      >
        {translate(lang, "closing.otherLang")}
      </button>
      <button
        type="button"
        className="account-open"
        aria-label={translate(lang, "account.open")}
        data-testid="account-open"
        onClick={() => {
          setAccountOpen(true);
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      </button>
      {accountOpen && (
        <AccountSheet
          account={account}
          community={community}
          installer={installer}
          lang={lang}
          onDeleted={onAccountDeleted}
          onClose={() => {
            setAccountOpen(false);
          }}
        />
      )}
    </>
  );
  return (
    <ClosedSeason
      state={state}
      lang={lang}
      scene={scene}
      top={top}
      loadPodium={community?.podium ?? null}
    />
  );
}
