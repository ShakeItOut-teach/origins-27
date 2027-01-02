/**
 * La porte du jeu (R-139, tâche A5) : tant que la saison est ouverte, le jeu ; dès sa fermeture,
 * l'écran de fermeture prend sa place. Il ne garde que ce qui n'agit pas sur la partie : la
 * langue, le compte (pour lier un e-mail et garder sa planche) et la discussion de l'alliance
 * (ADR 0024, décision 3 : « Oui il peut encore l'ouvrir pendant une semaine et parler avec son
 * alliance »).
 *
 * Le magasin démarre ici, et non dans le jeu : après la fermeture aussi, il redemande la partie
 * au serveur, qui fait foi, et la visite est comptée. React lance les effets des enfants avant
 * ceux du parent : le jeu s'abonne aux événements avant le premier tic.
 */
import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ComponentProps } from "react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { App } from "../App";
import { cellScene } from "../cell/scene";
import { profileTab, settingsTab } from "../game/accountTabParts";
import { preload } from "../game/lazyPart";
import { seasonClosed } from "../game/season-end";
import type { SessionStatus } from "../game/session";
import { translate } from "../game/text";
import { ChatPanel } from "./ChatPanel";
import { CrashScreen } from "./CrashScreen";
import { GlyphButton } from "./GlyphButton";
import { AccountSheet, accountSheet } from "./LazyAccountSheet";
import { ClosedSeason, closedSeason } from "./LazyClosedSeason";
import { FriendLink } from "./LazyFriendLink";
import { ScreenGlyph } from "./ScreenGlyph";

/** Ce que reçoit le jeu, dont l'heure de l'appareil, celle que suit le magasin du jeu. */
type Props = ComponentProps<typeof App> & { readonly session: Entry | null };
type Entry = Pick<SessionStatus, "crowded" | "subscribe">;
const OPEN: Entry = { crowded: () => false, subscribe: () => () => undefined };

/**
 * La partie figée garde l'heure de la fermeture ; la discussion, elle, continue : le temps
 * écoulé depuis chaque message se mesure à l'heure de l'appareil, relue chaque minute.
 */
const CHAT_CLOCK_MS = 60_000;

export function SeasonGate(props: Props) {
  const { clock, session, ...game } = props;
  const entry = session ?? OPEN;
  const { store } = game;
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const crowded = useSyncExternalStore(entry.subscribe, entry.crowded);
  const silent = useSyncExternalStore(store.subscribe, store.isSilent);
  useEffect(() => store.start(), [store]);
  useEffect(() => {
    const stops = [
      preload(accountSheet),
      preload(profileTab),
      preload(settingsTab),
      preload(closedSeason),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, []);
  if ((crowded || silent) && !store.isReady())
    return <CrashScreen lang={game.lang} reason={crowded ? "crowded" : "silent"} />;
  return store.isReady() && seasonClosed(state) ? (
    <Closed {...game} clock={clock} state={state} />
  ) : (
    <App {...game} clock={clock} />
  );
}

function Closed({
  store,
  state,
  clock,
  lang,
  onSwitchLang,
  account,
  community,
  installer,
  onAccountDeleted,
}: ComponentProps<typeof App> & { readonly state: PlayerState }) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [now, setNow] = useState(clock);
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(clock());
    }, CHAT_CLOCK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [clock]);
  // La partie est figée : la scène ne change que si le serveur en envoie une autre.
  const scene = useMemo(() => cellScene(state, describeCreature(state)), [state]);
  const top = (
    <>
      <GlyphButton
        name={translate(lang, "account.open")}
        className="account-open"
        testId="account-open"
        onClick={() => {
          setAccountOpen(true);
        }}
      >
        <ScreenGlyph id="account" />
      </GlyphButton>
      <FriendLink {...{ lang, store }} isHeld />
      {accountOpen && (
        <AccountSheet
          play={null}
          account={account}
          community={community}
          installer={installer}
          lang={lang}
          // Saison close : plus d'attaque ni de chantier, aucune notification à proposer.
          tier={0}
          troopRank={1}
          onDeleted={onAccountDeleted}
          onSwitchLang={onSwitchLang}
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
      loadTournament={community?.tournament ?? null}
      chat={
        state.alliance === null ? null : (
          <ChatPanel titled lang={lang} community={community} now={now} />
        )
      }
    />
  );
}
