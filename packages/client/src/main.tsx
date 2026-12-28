import "@fontsource/ibm-plex-mono/500.css";
import "./theme/tokens.css";
import "./theme/app.css";
import "./theme/fields.css";
import "./ui/OrganelleSheet.css";
import "./ui/Notes.css";
import "./theme/plate.css";
import "./theme/motion.css";
import "./theme/pinch.css";
import { StrictMode, useEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { browserSide, moveAgain, settleAddress } from "./addressBoot";
import { settlePassage } from "./passageBoot";
import { bringsCode, createApi, isLinkReturn } from "./game/api";
import type { ApiDeps } from "./game/api";
import { leaveHeldPage } from "./game/backMark";
import { SERVER } from "./game/config";
import { Friends } from "./game/friendDesk";
import { createPlayedLink } from "./game/playedLink";
import { Raiding } from "./game/raiding";
import { countGesturesOn, noteGesture } from "./game/gestures";
import type { KeptDesk } from "./game/keptDesk";
import { readLinkReturn } from "./game/linkAddress";
import { isFormerHost } from "./game/newAddress";
import { Kept, comeBackTo, offeredOf } from "./game/keptDesk";
import { dropOrphanGame } from "./game/orphanGame";
import { isNotifyOpen, openedFromNotification } from "./game/notify";
import { followVisibility } from "./game/pageVisibility";
import { keepPinchSettingOn, viewportContent } from "./game/pinch";
import { keepSoundSettingsOn } from "./game/soundSettings";
import { TRIAL_SAVE_KEY, readSpeed, resetTrial, trialClock } from "./game/speed";
import { NameReports } from "./game/reportDesk";
import { SAVE_KEY, createStore } from "./game/store";
import { forgetArrival } from "./game/arrival";
import { friendAddress, keepFriend } from "./game/friendLink";
import { sanctionTexts } from "./game/sanction";
import { stopWhenTooOld } from "./game/tooOld";
import { initialLang, saveLang } from "./game/text";
import type { Lang } from "./game/text";
import { deviceKind, installMode, rememberSource, sourceOf } from "./game/visit";
import type { Installer } from "./game/visit";
import { CrashScreen } from "./ui/CrashScreen";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import { KeptGameGate } from "./ui/KeptGameGate";
import { AddressMoveSheet, LinkArrivalSheet, SanctionSheet } from "./ui/OnDemandViews";
import type { AddressView } from "./ui/AddressMoveSheet";
import { OutdatedGate } from "./ui/OutdatedGate";
import { SessionLostSheet } from "./ui/SessionLostSheet";
import { SoundDirector } from "./ui/SoundDirector";
import { SeasonGate } from "./ui/SeasonGate";
import { SpeedBadge } from "./ui/SpeedBadge";
import { Voice } from "./ui/Voice";

const rootElement = document.getElementById("root");
if (rootElement === null) throw new Error("Élément #root introuvable");
const root = createRoot(rootElement);

// Le déménagement vers la nouvelle adresse (ADR 0132) passe avant tout : à l'ancienne adresse,
// la page part pour la nouvelle avant d'avoir rien lu, rien créé ni rien demandé au serveur.
// Pendant le transfert, une attente se voit (chargée à la demande). Arrivée après la fin du
// transfert, elle ne recouvre pas le jeu ; jamais arrivée, le transfert continue sans elle (sa
// durée est bornée, puis la fenêtre parle).
let moving = true;
const browser = browserSide(
  () => {
    void import("./ui/AddressWait")
      .then(({ AddressWait }) => {
        if (!moving) return;
        const lang = initialLang(window.localStorage, navigator.languages);
        root.render(<AddressWait lang={lang} Voice={Voice} />);
      })
      .catch(() => undefined);
  },
  () => Date.now(),
);
const addressBoot = await settleAddress(SERVER, browser);
moving = false;
leaveHeldPage(window.history);

// D'où vient le joueur : on le lit avant de nettoyer l'adresse, et on ne retient que la première fois.
const source = rememberSource(
  window.localStorage,
  sourceOf(window.location.search, document.referrer, window.location.hostname),
);

const friend = friendAddress(window.location.search);
if (friend.given) {
  if (friend.code !== null) keepFriend(window.localStorage, friend.code);
  const { pathname, hash } = window.location;
  window.history.replaceState(null, "", pathname + friend.search + hash);
}

// Installé sur l'écran d'accueil ? Android et ordinateur le disent par le mode d'affichage,
// l'iPhone par un drapeau à lui.
const iphoneApp = (navigator as { standalone?: boolean }).standalone === true;
const standalone = (): boolean =>
  window.matchMedia("(display-mode: standalone)").matches || iphoneApp;

/** Le navigateur propose l'installation par un événement qu'il faut garder pour plus tard. */
interface InstallEvent extends Event {
  readonly prompt: () => Promise<unknown>;
}
let installEvent: InstallEvent | null = null;
const installListeners = new Set<() => void>();
const installChanged = (): void => {
  for (const listener of installListeners) listener();
};
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installEvent = event as InstallEvent;
  installChanged();
});
window.addEventListener("appinstalled", () => {
  installEvent = null;
  installChanged();
});
const { userAgent, maxTouchPoints } = navigator;
const agent = { userAgent, maxTouchPoints };
const installer: Omit<Installer, "passage"> = {
  mode: () =>
    installMode({
      standalone: standalone(),
      canPrompt: installEvent !== null,
      ...agent,
    }),
  install() {
    void installEvent?.prompt();
    installEvent = null;
    installChanged();
  },
  subscribe(listener) {
    installListeners.add(listener);
    return () => installListeners.delete(listener);
  },
};

// Hors connexion, le jeu s'ouvre quand même : un petit programme garde la page en réserve.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}

// Essai accéléré (×60, ×600) : une partie à part, sur l'appareil, sans serveur.
const speed = readSpeed(window.location.search, window.localStorage);
const params = new URLSearchParams(window.location.search);
if (params.has("vitesse")) {
  if (params.has("recommencer")) {
    resetTrial(window.localStorage);
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.hash);
}
const trial = speed !== 1;
// Un peu de place en bas de page : le rappel de l'essai ne cache rien.
if (trial) document.body.classList.add("trial");

// Retour d'un lien reçu par e-mail : il n'ouvre la partie que si cet appareil l'a demandé
// (règle F-06). Une session posée telle quelle dans l'adresse n'est jamais adoptée.
const address = { search: window.location.search, hash: window.location.hash };
const linkReturn = SERVER !== null && isLinkReturn(address);
if (linkReturn && bringsCode(address)) {
  // La session va peut-être changer : la partie affichée attend celle du serveur, qui la garde.
  window.localStorage.removeItem(SAVE_KEY);
  forgetArrival(window.localStorage);
}

/**
 * Ce qui relie les onglets ouverts sur l'appareil : un verrou pour ne renouveler la session
 * qu'un onglet à la fois (quand le navigateur en a un), et l'écoute du stockage partagé.
 */
function tabLinks(): Pick<ApiDeps, "locks" | "watch"> {
  const locks = (navigator as { locks?: LockManager }).locks;
  const watch = (listener: (key: string | null) => void): void => {
    window.addEventListener("storage", (event) => {
      listener(event.key);
    });
  };
  if (locks === undefined) return { watch };
  return { watch, locks: { request: (name, run) => locks.request(name, () => run()) } };
}

// La sorte d'appareil : pour les visites, et pour les mesures du son.
const device = deviceKind(
  Math.min(window.screen.width, window.screen.height),
  navigator.maxTouchPoints > 0,
);

const passage = await settlePassage({
  server: trial ? null : SERVER,
  ...{ browser, iphoneApp, link: readLinkReturn(address).kind, ...agent },
  lang: () => initialLang(window.localStorage, navigator.languages),
  render: (page) => {
    root.render(page);
  },
});
const homeScreen: Installer = { ...installer, passage };

const played = createPlayedLink();
const api =
  SERVER === null || trial
    ? null
    : createApi({
        ...SERVER,
        fetch: (input, init) => window.fetch(input, init),
        storage: window.localStorage,
        now: () => Date.now(),
        former: isFormerHost(window.location.hostname),
        ...(linkReturn ? { address } : {}),
        ...tabLinks(),
        onOtherPlayer: () => {
          if (!document.hidden) window.location.reload();
        },
        onDeadLink: () => {
          window.history.replaceState(null, "", window.location.pathname);
          window.location.reload();
        },
        played,
        visitInfo: () => ({
          lang: initialLang(window.localStorage, navigator.languages),
          device,
          installed: standalone(),
          source,
        }),
      });

// Les gestes faits à l'écran ne se comptent que s'ils peuvent partir au serveur (règle C-17).
if (api !== null) {
  countGesturesOn(window.localStorage);
  dropOrphanGame(window.localStorage);
}

// Le jeu ouvert en touchant une notification (QV-20) : compté une fois, puis l'adresse nettoyée.
if (openedFromNotification(window.location.search)) {
  noteGesture("notifyOpen");
  window.history.replaceState(null, "", window.location.pathname + window.location.hash);
}
// … ou ramené devant, déjà ouvert : le programme de mise en réserve prévient la page.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event: MessageEvent<unknown>) => {
    if (isNotifyOpen(event.data)) noteGesture("notifyOpen");
  });
}

// Le son : ses réglages restent sur l'appareil (ADR 0071).
keepSoundSettingsOn(window.localStorage);

// Le zoom à deux doigts : coupé dans l'application installée sur un écran tactile (téléphone,
// tablette), sauf si le joueur le rallume
// dans « Ma partie » (ADR 0088). Android lit la balise viewport ; l'iPhone, non : son geste de
// zoom est retenu, et la page ne laisse au doigt que le défilement.
let pinchOff = false;
keepPinchSettingOn(window.localStorage, standalone() && device !== "desktop", (allowed) => {
  pinchOff = !allowed;
  document
    .querySelector('meta[name="viewport"]')
    ?.setAttribute("content", viewportContent(allowed));
  document.documentElement.classList.toggle("no-pinch", !allowed);
});
document.addEventListener("gesturestart", (event) => {
  if (pinchOff) event.preventDefault();
});

// L'adresse est nettoyée une fois le lien réglé ; après une panne, elle garde le code pour
// réessayer.
void api?.link.then((arrival) => {
  if (linkReturn && arrival !== "failed") {
    window.history.replaceState(null, "", window.location.pathname);
  }
});

// Un serveur plus récent que ce site : plus rien ne part, l'écran propose de recharger (R-06).
const guarded = api === null ? null : stopWhenTooOld(api);

const clock = trial ? trialClock(window.localStorage, () => Date.now(), speed) : () => Date.now();
const store = createStore({
  clock,
  ...(trial ? { saveKey: TRIAL_SAVE_KEY } : {}),
  storage: window.localStorage,
  newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1,
  page: window,
  ...(guarded === null ? {} : { remote: guarded.remote }),
});
// Revenu dans le jeu sans recharger la page (souvent, sur un téléphone) : le jeu redemande ce qui
// s'est passé ; la page cachée dit que le joueur part.
followVisibility(document, store);
const desk = api === null ? null : { ask: api.community.friends, clock, link: played, store };
const restart = (): void => {
  window.localStorage.removeItem(SAVE_KEY);
  forgetArrival(window.localStorage);
  window.location.reload();
};
const keptDesk: KeptDesk | null =
  api === null
    ? null
    : {
        games: offeredOf(api.kept),
        onOpened: (game) => {
          comeBackTo(window.localStorage, game);
          window.location.reload();
        },
      };
const reportDesk = api === null ? null : { ask: api.community.playerName, store };

function Root() {
  const [lang, setLang] = useState<Lang>(() =>
    initialLang(window.localStorage, navigator.languages),
  );
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const sanction = useSyncExternalStore(store.subscribe, store.getSanction);
  const raiding = useSyncExternalStore(store.subscribe, store.getRaiding);
  const [addressView, setAddressView] = useState<AddressView | null>(addressBoot?.view ?? null);
  const addressSheet = addressView !== null && (
    <AddressMoveSheet
      view={addressView}
      lang={lang}
      onRetry={() => {
        void addressBoot?.retry().then(setAddressView);
      }}
      onMoveAgain={() => {
        moveAgain(browser);
      }}
    />
  );
  // Le serveur n'a pas dit où est la partie : rien d'autre ne s'ouvre, pas même un compte neuf.
  if (addressView?.kind === "unreachable") return addressSheet;
  // Une erreur de rendu ne laisse jamais une page blanche : la barrière propose de recharger.
  return (
    <ErrorBoundary fallback={<CrashScreen lang={lang} />}>
      {/* Un site devenu trop ancien pour le serveur : le jeu laisse sa place à « Recharger ». */}
      <OutdatedGate outdated={guarded?.outdated ?? null} lang={lang}>
        {speed !== 1 && <SpeedBadge speed={speed} lang={lang} />}
        {addressSheet}
        {api !== null && linkReturn && (
          <LinkArrivalSheet
            link={api.link}
            lang={lang}
            onRetry={() => {
              window.location.reload();
            }}
          />
        )}
        <KeptGameGate desk={keptDesk} lang={lang} />
        {/* Après la fiche du lien, avant la session perdue : même couche, l'ordre décide. */}
        {api !== null && sanctionTexts(sanction) !== null && sanction !== null && (
          <SanctionSheet notice={sanction} lang={lang} onSeen={api.sanctionSeen} />
        )}
        {api !== null && (
          <SessionLostSheet
            session={api.session}
            account={api.account}
            kept={keptDesk}
            lang={lang}
            onStartOver={() => {
              // Le choix du joueur : une nouvelle partie, l'ancienne n'est plus montrée ici.
              api.session.startOver();
              restart();
            }}
          />
        )}
        <SoundDirector store={store} device={device} />
        <Friends.Provider value={desk}>
          <NameReports.Provider value={reportDesk}>
            <Kept.Provider value={keptDesk}>
              <Raiding.Provider value={raiding}>
                <SeasonGate
                  store={store}
                  clock={clock}
                  session={api?.session ?? null}
                  account={api?.account ?? null}
                  community={api?.community ?? null}
                  installer={homeScreen}
                  onAccountDeleted={restart}
                  lang={lang}
                  onSwitchLang={() => {
                    const next = lang === "fr" ? "en" : "fr";
                    saveLang(window.localStorage, next);
                    setLang(next);
                  }}
                />
              </Raiding.Provider>
            </Kept.Provider>
          </NameReports.Provider>
        </Friends.Provider>
      </OutdatedGate>
    </ErrorBoundary>
  );
}

root.render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
