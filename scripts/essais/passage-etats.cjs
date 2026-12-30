const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15";
const SAFARI = `${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`;
const CHROME = `${IPHONE} CriOS/140.0 Mobile/15E148 Safari/604.1`;
const FIREFOX = `${IPHONE} FxiOS/140.0 Mobile/15E148 Safari/604.1`;

const CODE = "47291836";
const LEFT = 14 * 60_000;
const TEXT = "A".repeat(43);
const KEYS = { x: TEXT, y: TEXT, d: TEXT, salt: "A".repeat(22) };
const WAIT = { step: "wait", secret: TEXT, keys: KEYS, back: false, keep: null, guest: null };
const GIVE = { step: "give", receipt: TEXT, code: CODE, session: "here", until: 1, guest: null };
const ERASE = { step: "erase", secret: TEXT, loser: null, chosen: null };
const GONE = { step: "gone" };
const COMING = { name: "Corail", level: 12, since: Date.UTC(2026, 11, 2, 12) };
const YOUNG = { name: null, level: 3, since: Date.UTC(2026, 11, 26, 12) };
const CHOICE = { status: "choice", coming: COMING, here: YOUNG };
const UNKNOWN = {
  status: "choice",
  coming: { ...COMING, level: null },
  here: { ...YOUNG, level: null },
};
const WAITING = { status: "waiting", code: CODE, left: LEFT };
const SETTINGS = ["account-open", "account-tab-settings"];
const PASSAGE_KEY = "o27.passage.v1";

const APP = { app: true };
const FRESH = { ...APP, fresh: true };
const TYPING = { passage: { step: "type" }, type: CODE, press: ["passage-send"] };
const SENDING = { ...TYPING, press: ["passage-send", "passage-yes"] };
const CHOOSING = { ...APP, passage: WAIT, replies: { attendre: CHOICE } };
const ENTRY = { ...APP, game: true, open: [...SETTINGS, "passage-act"], is: "passage-entry" };
const KEPT = { passage: GONE, kept: true, is: "passage-gone" };

const APP_SCENES = {
  "01-appli-premiere-ouverture": { ...FRESH, is: "passage-ask" },
  "01b-appli-question-en-attente": {
    ...{ ...FRESH, press: ["passage-find"], replies: { ouvrir: "never" } },
    ...{ is: "passage-ask", waits: "passage-find" },
  },
  "02-appli-code": { ...FRESH, press: ["passage-find"], is: "passage-code", says: ["4729"] },
  "02b-appli-code-copie": {
    ...{ ...FRESH, press: ["passage-find", "passage-copy"], copy: "ok", is: "passage-code" },
    tells: { fr: "Code copié", en: "Code copied" },
  },
  "02c-appli-copie-refusee": {
    ...{ ...FRESH, press: ["passage-find", "passage-copy"], copy: "refused", is: "passage-code" },
    ...{ also: "passage-copy-refused", alert: true },
  },
  "02d-appli-code-sans-reponse": {
    ...{ ...APP, passage: WAIT, replies: { attendre: [WAITING, 500] } },
    ...{ is: "passage-code", alert: true, says: ["4729"] },
  },
  "02e-appli-fermeture-en-attente": {
    ...{ ...FRESH, press: ["passage-find", "glyph-close"], replies: { fermer: "never" } },
    ...{ is: "passage-code", waits: "glyph-close" },
  },
  "12-appli-code-perime": {
    ...{ ...APP, passage: WAIT, replies: { attendre: { status: "expired" } } },
    ...{ is: "passage-expired", also: "glyph-close" },
  },
  "12b-appli-nouveau-code-en-attente": {
    ...{ ...APP, passage: WAIT, press: ["passage-again"] },
    replies: { attendre: { status: "expired" }, fermer: "never" },
    ...{ is: "passage-expired", waits: "passage-again" },
  },
  "13-appli-choix": { ...CHOOSING, is: "passage-choice", says: ["Corail", "12"] },
  "13b-appli-effacer-celle-de-l-appli": {
    ...{ ...CHOOSING, press: ["passage-keep-coming"], is: "passage-erase" },
    first: "passage-erase-no",
  },
  "13c-appli-effacer-celle-du-navigateur": {
    ...{ ...CHOOSING, press: ["passage-keep-here"], is: "passage-erase", says: ["Corail"] },
    first: "passage-erase-no",
  },
  "13d-appli-choix-sans-niveau": {
    ...{ ...CHOOSING, replies: { attendre: UNKNOWN }, is: "passage-choice", says: ["Corail"] },
  },
  "13e-appli-effacer-sans-niveau": {
    ...{ ...CHOOSING, replies: { attendre: UNKNOWN }, press: ["passage-keep-here"] },
    ...{ is: "passage-erase", says: ["Corail"], first: "passage-erase-no" },
  },
  "13f-appli-choix-remis-en-attente": {
    ...{ ...CHOOSING, replies: { attendre: CHOICE, fermer: "never" }, press: ["passage-later"] },
    ...{ is: "passage-choice", waits: "passage-later" },
  },
  "13g-appli-effacement-en-attente": {
    ...{ ...CHOOSING, replies: { attendre: CHOICE, choisi: "never" } },
    press: ["passage-keep-coming", "passage-erase-yes"],
    ...{ is: "passage-erase", waits: "passage-erase-yes" },
  },
  "14-appli-reussite": { ...APP, passage: "swap", silent: true, is: "passage-done" },
  "14b-appli-reussite-notifications": { ...APP, passage: "swap", is: "passage-notify" },
  "14c-appli-garde-la-sienne": { ...APP, passage: "swap", keep: "here", is: "passage-stayed" },
  "15-appli-refusee": { ...APP, passage: "swap", refused: "coming", is: "passage-refused" },
  "15b-appli-partie-d-ici-perdue": {
    ...{ ...APP, passage: "swap", keep: "here", refused: "here", is: "passage-kept" },
    tells: { fr: "navigateur", en: "browser" },
  },
  "15c-appli-partie-d-ici-perdue-sans-verrou": {
    ...{ ...APP, passage: "swap", keep: "here", refused: "here", unlocked: true },
    is: "passage-shut",
  },
  "16b-appli-apres": { ...APP, passage: GONE, is: "passage-gone" },
  "18-appli-retrouver": { ...APP, game: true, open: SETTINGS, is: "passage-entry" },
  "18b-appli-retrouver-en-attente": {
    ...{ ...ENTRY, passage: ERASE, replies: { finir: "never" }, waits: "passage-act" },
  },
  "18c-appli-retrouver-en-panne": {
    ...{ ...ENTRY, passage: ERASE, replies: { finir: 500 }, alert: true },
  },
  "18d-appli-retrouver-appareil-plein": { ...ENTRY, full: PASSAGE_KEY, alert: true },
  "20b-appli-panne-avec-croix": {
    ...{ ...APP, passage: WAIT, replies: { attendre: 500 } },
    ...{ is: "passage-failed", also: "glyph-close" },
  },
  "21-appli-attente": {
    ...{ ...APP, passage: WAIT, replies: { attendre: "never" }, is: "boot-wait" },
  },
  "22-fichier-en-retard": { ...APP, passage: WAIT, holds: true, is: "boot-wait" },
  "23-fichier-absent": { ...APP, passage: WAIT, holds: true, is: "late" },
  "24-appli-appareil-plein": {
    ...{ ...FRESH, press: ["passage-find"], full: PASSAGE_KEY, is: "passage-full" },
  },
};

const BROWSER_SCENES = {
  "03-navigateur-proposer": { game: true, open: SETTINGS, is: "passage-entry" },
  "04-navigateur-installer-chrome": {
    ...{ game: true, agent: CHROME, open: [...SETTINGS, "passage-act"] },
    ...{ is: "passage-install-chrome", also: "menu-back" },
  },
  "05-navigateur-installer-safari": {
    ...{ game: true, open: [...SETTINGS, "passage-act"] },
    ...{ is: "passage-install-safari", also: "menu-back" },
  },
  "05b-navigateur-installer-autre": {
    ...{ game: true, agent: FIREFOX, open: [...SETTINGS, "passage-act"] },
    ...{ is: "passage-install-other", also: "menu-back" },
  },
  "06-navigateur-taper": {
    ...{ game: true, open: [...SETTINGS, "passage-type-open"], is: "passage-type" },
  },
  "06b-navigateur-clavier-vide": { passage: { step: "type" }, keys: true },
  "06c-navigateur-clavier-code-faux": {
    ...{ ...TYPING, replies: { voir: { status: "wrong" } }, alert: true, keys: true },
  },
  "06d-navigateur-code-en-attente": {
    ...{ ...TYPING, replies: { voir: "never" }, waits: "passage-send" },
  },
  "07-navigateur-code-faux": { ...TYPING, replies: { voir: { status: "wrong" } }, alert: true },
  "08-navigateur-code-perime": { ...TYPING, replies: { voir: { status: "expired" } }, alert: true },
  "08b-navigateur-code-d-ici": { ...TYPING, replies: { voir: { status: "same" } }, alert: true },
  "09-navigateur-trop-d-essais": { ...TYPING, replies: { voir: 429 }, alert: true },
  "09b-navigateur-partie-changee": {
    ...{ ...TYPING, press: ["passage-send", { opens: "kept" }, "passage-yes"], alert: true },
  },
  "10-navigateur-confirmer": { ...TYPING, is: "passage-confirm", says: ["4729"] },
  "10b-navigateur-envoi-en-attente": {
    ...{ ...SENDING, replies: { donner: "never" }, is: "passage-confirm", waits: "passage-yes" },
  },
  "10c-navigateur-envoi-en-attente-retour": {
    ...{ ...SENDING, replies: { donner: "never" }, is: "passage-confirm", waits: "passage-yes" },
    ...{ back: true, also: "back-note" },
  },
  "11-navigateur-prete": { ...SENDING, is: "passage-ready" },
  "11b-navigateur-prete-sans-reponse": {
    ...{ ...SENDING, replies: { reprendre: 500 }, is: "passage-lost" },
  },
  "11c-navigateur-garder-en-attente": {
    ...{ ...SENDING, press: [...SENDING.press, "passage-cancel"], replies: { annuler: "never" } },
    ...{ is: "passage-ready", waits: "passage-cancel" },
  },
  "14d-navigateur-reussite": { passage: "swap", is: "passage-done" },
  "16-navigateur-apres": { passage: GONE, is: "passage-gone" },
  "17-navigateur-apres-partie-gardee": { ...KEPT, also: "kept-entry" },
  "17b-navigateur-retirer-la-partie-gardee": {
    ...{ ...KEPT, press: ["kept-forget"], also: "kept-forget-yes" },
  },
  "17c-navigateur-partie-gardee-morte": {
    ...{ ...KEPT, press: ["kept-open"], refused: "kept", also: "kept-drop", alert: true },
  },
  "19-navigateur-ramener": { passage: GONE, press: ["passage-back"], is: "passage-code" },
  "19b-navigateur-ramener-en-attente": {
    ...{ passage: GONE, press: ["passage-back"], replies: { ouvrir: "never" } },
    ...{ is: "passage-gone", waits: "passage-back" },
  },
  "25-langue-changee-avant-le-passage": {
    ...{ game: true, open: [...SETTINGS, "menu-lang", "passage-type-open"], swaps: true },
    tells: { fr: "Take my game with me", en: "Emporter ma partie" },
  },
  "26-langue-arrivee-pendant-le-passage": {
    ...{ passage: { step: "type" }, type: CODE, misses: true },
    tells: { fr: "Emporter ma partie", en: "Take my game with me" },
  },
  "20-navigateur-panne": { passage: GIVE, replies: { reprendre: 500 }, is: "passage-failed" },
};

module.exports = {
  ...{ CODE, SAFARI, TEXT },
  SCENES: { ...APP_SCENES, ...BROWSER_SCENES },
  USUAL: {
    ouvrir: { status: "open", code: CODE, left: LEFT },
    attendre: WAITING,
    fermer: { status: "expired" },
    voir: { status: "open", minutes: 2 },
    donner: { status: "ready", left: LEFT },
    reprendre: { status: "waiting" },
    annuler: { status: "kept" },
    finir: { status: "done" },
  },
};
