import type { Lang } from "./game/spoken";

export interface EmptyPageWords {
  readonly title: string;
  readonly text: string;
  readonly retry: string;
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

export async function findPage(ms: number): Promise<"site" | "reserve" | null> {
  const asked = fetch("/", { cache: "no-store", signal: cutAfter(ms) });
  const hasSite = await asked.then(({ ok }) => ok).catch(() => false);
  return hasSite ? "site" : hasPageInReserve();
}

export async function hasPageInReserve(): Promise<"reserve" | null> {
  try {
    return (await caches.match("/")) === undefined ? null : "reserve";
  } catch {
    return null;
  }
}

export async function takeFromReserve(url: string): Promise<() => Promise<void>> {
  const taken: (() => Promise<void>)[] = [];
  const putBack = async (): Promise<void> => {
    for (const put of taken) await put();
  };
  try {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys(url, { ignoreVary: true })) {
        const kept = await cache.match(request);
        if (kept === undefined || !(await cache.delete(request))) continue;
        taken.push(() => cache.put(request, kept));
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
  const putBack = await takeFromReserve(url);
  const asked = fetch(url, { cache: "reload", signal });
  if (!(await asked.then(isWhole).catch(() => false))) await putBack().catch(() => undefined);
}

export function gameFiles(): readonly string[] {
  const scripts = document.querySelectorAll<HTMLScriptElement>("script[src]");
  const links = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="modulepreload"],link[rel="stylesheet"]',
  );
  return [...[...scripts].map(({ src }) => src), ...[...links].map(({ href }) => href)];
}

export function comesFromGame(event: Event): boolean {
  let from = "";
  if (event instanceof ErrorEvent) from = event.filename;
  else if (event instanceof PromiseRejectionEvent) {
    const reason: unknown = event.reason;
    if (typeof reason === "object" && reason !== null && "stack" in reason)
      from = typeof reason.stack === "string" ? reason.stack : "";
  } else if (event.target instanceof HTMLScriptElement) from = event.target.src;
  return from.includes("/assets/");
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

export function drawMessage(
  words: EmptyPageWords,
  onRetry: () => Promise<void>,
): readonly [HTMLElement, HTMLButtonElement] {
  const section = document.createElement("section");
  section.className = "crash";
  section.dataset.testid = "empty-page";
  section.setAttribute("role", "alert");
  section.setAttribute("aria-labelledby", "empty-page-title");
  const title = document.createElement("h1");
  title.className = "crash-title";
  title.id = "empty-page-title";
  title.textContent = words.title;
  const text = document.createElement("p");
  text.className = "crash-text";
  text.textContent = words.text;
  const button = document.createElement("button");
  button.className = "button";
  button.type = "button";
  button.textContent = words.retry;
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    button.textContent = words.wait;
    void onRetry().finally(() => {
      button.removeAttribute("aria-disabled");
      button.textContent = words.retry;
    });
  });
  section.append(title, text, button);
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

export function guardEmptyPage(setup: EmptyPageSetup): void {
  let message: Element | null = null;
  let isOpen = false;
  let isAsking = false;
  let arrived = 0;
  let quiet = 0;
  const root = (): HTMLElement | null => document.getElementById("root");
  const isEmpty = (): boolean => !isOpen && (root()?.firstElementChild ?? null) === message;
  const isBare = (): boolean => message === null && isEmpty();
  const mark = (sign: string): void => {
    const add = (marks: string): string => `${marks}${sign}`.slice(-setup.marksMax);
    rewriteKept(() => localStorage, setup.marksKey, add);
  };
  const retry = async (): Promise<void> => {
    const [source] = await Promise.all([findPage(setup.answerMs), pause(600)]);
    if (source === "site") {
      const signal = cutAfter(setup.renewMs);
      await Promise.all(gameFiles().map((url) => renewFile(url, signal)));
    }
    if (source === null || !isEmpty()) return;
    location.reload();
    await pause(setup.answerMs);
  };
  const say = (): void => {
    const place = root();
    if (place === null || !isBare()) return;
    const lang = playerLang(setup.langKey);
    document.documentElement.lang = lang;
    const [section, button] = drawMessage(setup.words[lang], retry);
    message = section;
    place.append(section);
    showWithoutStyles();
    button.focus();
    mark(setup.shownMark);
  };
  const lose = async (event: Event): Promise<void> => {
    if (isAsking || !isBare() || !comesFromGame(event)) return;
    isAsking = true;
    const tab = (): Storage => sessionStorage;
    const isFirst = rewriteKept(tab, setup.reloadedKey, (kept) => (kept === "" ? kept : null));
    const canReload = isFirst && (await findPage(setup.answerMs)) !== null;
    if (!isBare()) return;
    if (canReload && rewriteKept(tab, setup.reloadedKey, () => "1")) {
      quiet = 0;
      mark(setup.reloadedMark);
      location.reload();
    } else say();
  };
  const onLoss = (event: Event): void => void lose(event);
  addEventListener("error", onLoss, true);
  addEventListener("unhandledrejection", onLoss);
  const watch = setInterval(() => {
    if (isEmpty()) {
      const files = performance.getEntriesByType("resource").length;
      quiet = files > arrived ? 0 : quiet + 1;
      arrived = files;
      if (quiet >= setup.quietSeconds) say();
      return;
    }
    isOpen = true;
    clearInterval(watch);
    removeEventListener("error", onLoss, true);
    removeEventListener("unhandledrejection", onLoss);
    rewriteKept(
      () => sessionStorage,
      setup.reloadedKey,
      (kept) => (kept === "" ? null : ""),
    );
  }, 1000);
}

export const EMPTY_PAGE_PARTS = [
  rewriteKept,
  pause,
  cutAfter,
  findPage,
  hasPageInReserve,
  takeFromReserve,
  isWhole,
  renewFile,
  gameFiles,
  comesFromGame,
  showWithoutStyles,
  drawMessage,
  readLang,
  playerLang,
  guardEmptyPage,
] as const;
