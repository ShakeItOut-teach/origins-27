import type { Lang } from "./game/spoken";

export interface EmptyPageMessage {
  readonly title: string;
  readonly text: string;
  readonly button: string;
}

export interface EmptyPageWords {
  readonly late: EmptyPageMessage;
  readonly crash: EmptyPageMessage;
  readonly wait: string;
}

export interface EmptyPageSetup {
  readonly words: Readonly<Record<Lang, EmptyPageWords>>;
  readonly langKey: string;
  readonly reloadedKey: string;
  readonly marksKey: string;
  readonly marksMax: number;
  readonly reloadedMark: string;
  readonly shownMark: string;
  readonly quietSeconds: number;
  readonly answerMs: number;
  readonly waitMs: number;
  readonly renewMs: number;
}

export function rewriteKept(
  shelf: () => Storage,
  key: string,
  next: (kept: string) => string | null,
): boolean {
  try {
    const value = next(shelf().getItem(key) ?? "");
    if (value === null) return false;
    shelf().setItem(key, value);
    return shelf().getItem(key) === value;
  } catch {
    return false;
  }
}

export function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function cutAfter(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => {
    controller.abort();
  }, ms);
  return controller.signal;
}

export function cutAfterSilence(ms: number): readonly [AbortSignal, () => void] {
  const controller = new AbortController();
  const cut = (): void => {
    controller.abort();
  };
  let timer = setTimeout(cut, ms);
  const hear = (): void => {
    clearTimeout(timer);
    timer = setTimeout(cut, ms);
  };
  return [controller.signal, hear];
}

export async function findPage(ms: number): Promise<"site" | "reserve" | null> {
  const asked = fetch("/", { cache: "no-store", signal: cutAfter(ms) });
  const isWell = await asked.then(({ ok }) => ok).catch(() => null);
  if (isWell === null) return hasPageInReserve();
  return isWell ? "site" : null;
}

export async function hasPageInReserve(): Promise<"reserve" | null> {
  try {
    return (await caches.match("/")) === undefined ? null : "reserve";
  } catch {
    return null;
  }
}

export async function copyReserve(url: string): Promise<() => Promise<void>> {
  const copies: (() => Promise<void>)[] = [];
  const putBack = async (): Promise<void> => {
    for (const put of copies) await put();
  };
  try {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys(url, { ignoreVary: true })) {
        const kept = await cache.match(request);
        if (kept !== undefined) copies.push(() => cache.put(request, kept));
      }
    }
  } catch {
    return putBack;
  }
  return putBack;
}

export async function isWhole(file: Response): Promise<boolean> {
  const isPage = (file.headers.get("content-type") ?? "").includes("text/html");
  return file.ok && !isPage && (await file.blob()).size > 0;
}

export async function renewFile(url: string, signal: AbortSignal): Promise<void> {
  const putBack = await copyReserve(url);
  const asked = fetch(url, { cache: "reload", signal });
  if (!(await asked.then(isWhole).catch(() => false))) await putBack().catch(() => undefined);
}

export async function renewFiles(urls: readonly string[], ms: number): Promise<void> {
  const [signal, hear] = cutAfterSilence(ms);
  await Promise.all(urls.map((url) => renewFile(url, signal).then(hear)));
}

export function gameFiles(): readonly string[] {
  const scripts = document.querySelectorAll<HTMLScriptElement>("script[src]");
  const links = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="modulepreload"],link[rel="stylesheet"]',
  );
  return [...[...scripts].map(({ src }) => src), ...[...links].map(({ href }) => href)];
}

export function missingFiles(): readonly string[] {
  return gameFiles().filter((url) => performance.getEntriesByName(url).length === 0);
}

export function lacksOnlyStyles(): boolean {
  const missing = missingFiles();
  return missing.length > 0 && missing.every((url) => url.endsWith(".css"));
}

export function comesFromGame(event: Event): boolean {
  let from = "";
  if (event instanceof ErrorEvent) from = event.filename;
  else if (event instanceof PromiseRejectionEvent) {
    const reason: unknown = event.reason;
    if (typeof reason === "object" && reason !== null && "stack" in reason)
      from = typeof reason.stack === "string" ? reason.stack : "";
  } else if (event.target instanceof HTMLScriptElement) from = event.target.src;
  return from.includes(`${location.origin}/assets/`);
}

export function showWithoutStyles(): void {
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) {
    if (link.sheet !== null) continue;
    link.media = "print";
    link.addEventListener("load", () => {
      link.media = "all";
    });
  }
}

export function reloadWith(hash: string): void {
  if (location.hash === "" && hash !== "")
    history.replaceState(history.state, "", location.pathname + location.search + hash);
  location.reload();
}

export function paintBarWhile(isHeld: () => boolean, section: HTMLElement, place: Element): void {
  const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (bar === null) return;
  const before = bar.content;
  bar.content = getComputedStyle(section).backgroundColor;
  new MutationObserver((_, watch) => {
    if (isHeld()) return;
    bar.content = before;
    watch.disconnect();
  }).observe(place, { childList: true });
}

export function drawScreen(testid: string, role: string): HTMLElement {
  const section = document.createElement("section");
  section.className = "crash";
  section.dataset.testid = testid;
  section.setAttribute("role", role);
  return section;
}

export function drawText(words: string): HTMLElement {
  const text = document.createElement("p");
  text.className = "crash-text";
  text.textContent = words;
  return text;
}

export function drawWait(words: string): HTMLElement {
  const section = drawScreen("empty-page-wait", "status");
  section.append(drawText(words));
  return section;
}

export function drawMessage(
  words: EmptyPageMessage,
  onRetry: () => Promise<void>,
): readonly [HTMLElement, HTMLButtonElement] {
  const section = drawScreen("empty-page", "alert");
  section.setAttribute("aria-labelledby", "empty-page-title");
  const title = document.createElement("h1");
  title.className = "crash-title";
  title.id = "empty-page-title";
  title.textContent = words.title;
  const button = document.createElement("button");
  button.className = "button";
  button.type = "button";
  button.textContent = words.button;
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    button.textContent = `${words.button}…`;
    void onRetry().finally(() => {
      button.removeAttribute("aria-disabled");
      button.textContent = words.button;
    });
  });
  section.append(title, drawText(words.text), button);
  return [section, button];
}

export function readLang(langKey: string): string | null {
  try {
    return localStorage.getItem(langKey);
  } catch {
    return null;
  }
}

export function playerLang(langKey: string): Lang {
  const kept = readLang(langKey);
  if (kept === "fr" || kept === "en") return kept;
  return navigator.languages[0]?.toLowerCase().startsWith("fr") === true ? "fr" : "en";
}

export function speak({ words, langKey }: EmptyPageSetup): EmptyPageWords {
  const lang = playerLang(langKey);
  document.documentElement.lang = lang;
  return words[lang];
}

export function addMark({ marksKey, marksMax }: EmptyPageSetup, sign: string): void {
  rewriteKept(
    () => localStorage,
    marksKey,
    (marks) => `${marks}${sign}`.slice(-marksMax),
  );
}

export function holdPlace() {
  let screen: Element | null = null;
  let isOpen = false;
  const root = (): HTMLElement | null => document.getElementById("root");
  const isEmpty = (): boolean => !isOpen && (root()?.firstElementChild ?? null) === screen;
  return {
    isEmpty,
    isUntouched: (): boolean => screen === null && isEmpty(),
    waitsLanguage: (): boolean => root()?.dataset.waitsLanguage !== undefined,
    open: (): void => {
      isOpen = true;
    },
    put: (section: HTMLElement): boolean => {
      const place = root();
      if (place === null) return false;
      const isFirst = screen === null;
      place.replaceChildren(section);
      screen = section;
      showWithoutStyles();
      if (isFirst) paintBarWhile(isEmpty, section, place);
      return true;
    },
  };
}

export function guardEmptyPage(setup: EmptyPageSetup): void {
  const { hash } = location;
  const tab = (): Storage => sessionStorage;
  const place = holdPlace();
  let relaunch: "ready" | "asking" | "spent" = "ready";
  let isSaid = false;
  let isBroken = false;
  let arrived = 0;
  let quiet = 0;
  const isBare = (): boolean => !isSaid && place.isEmpty();
  const retry = async (): Promise<void> => {
    const [source] = await Promise.all([findPage(setup.answerMs), pause(600)]);
    if (source === "site") await renewFiles(isBroken ? gameFiles() : missingFiles(), setup.renewMs);
    if (source === null || !place.isEmpty()) return;
    reloadWith(hash);
    await pause(setup.answerMs);
  };
  const say = (cause: "late" | "crash"): void => {
    if (!isBare()) return;
    const [section, button] = drawMessage(speak(setup)[cause], retry);
    isSaid = place.put(section);
    if (!isSaid) return;
    button.focus();
    addMark(setup, setup.shownMark);
  };
  const restart = async (cause: "late" | "crash", broken: string | null): Promise<void> => {
    relaunch = "asking";
    const isFirst = rewriteKept(tab, setup.reloadedKey, (kept) => (kept === "" ? kept : null));
    const source = isFirst ? await findPage(setup.answerMs) : null;
    if (source === "site" && broken !== null) await renewFile(broken, cutAfter(setup.answerMs));
    relaunch = "spent";
    quiet = 0;
    if (!isBare()) return;
    if (source !== null && rewriteKept(tab, setup.reloadedKey, () => "1")) {
      addMark(setup, setup.reloadedMark);
      reloadWith(hash);
    } else say(cause);
  };
  const onLoss = (event: Event): void => {
    if (!comesFromGame(event)) return;
    isBroken = true;
    if (relaunch !== "ready" || !isBare()) return;
    setTimeout(() => {
      if (place.isUntouched()) place.put(drawWait(speak(setup).wait));
    }, setup.waitMs);
    const isLost = event.target instanceof HTMLScriptElement;
    void restart(isLost ? "late" : "crash", event instanceof ErrorEvent ? event.filename : null);
  };
  const onSilence = (): void => {
    if (!isBare()) return;
    if (relaunch === "ready" && lacksOnlyStyles()) void restart("late", null);
    else say("late");
  };
  addEventListener("error", onLoss, true);
  addEventListener("unhandledrejection", onLoss);
  const watch = setInterval(() => {
    if (place.isEmpty()) {
      const files = performance.getEntriesByType("resource").length;
      const isHeld = relaunch === "asking" || place.waitsLanguage();
      quiet = files > arrived || isHeld ? 0 : quiet + 1;
      arrived = files;
      if (quiet >= setup.quietSeconds) onSilence();
      return;
    }
    place.open();
    clearInterval(watch);
    removeEventListener("error", onLoss, true);
    removeEventListener("unhandledrejection", onLoss);
    rewriteKept(tab, setup.reloadedKey, (kept) => (kept === "" ? null : ""));
  }, 1000);
}

export const EMPTY_PAGE_PARTS = [
  rewriteKept,
  pause,
  cutAfter,
  cutAfterSilence,
  findPage,
  hasPageInReserve,
  copyReserve,
  isWhole,
  renewFile,
  renewFiles,
  gameFiles,
  missingFiles,
  lacksOnlyStyles,
  comesFromGame,
  showWithoutStyles,
  reloadWith,
  paintBarWhile,
  drawScreen,
  drawText,
  drawWait,
  drawMessage,
  readLang,
  playerLang,
  speak,
  addMark,
  holdPlace,
  guardEmptyPage,
] as const;
