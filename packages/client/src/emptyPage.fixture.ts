import { vi } from "vitest";
import { emptyPageScript } from "./emptyPagePlugin";

const { runInNewContext } = (
  globalThis as unknown as {
    readonly process: {
      readonly getBuiltinModule: (name: "node:vm") => {
        readonly runInNewContext: (code: string, context: object) => unknown;
      };
    };
  }
).process.getBuiltinModule("node:vm");

export const ORIGIN = "https://origins27.com";
export const ENTRY_FILE = `${ORIGIN}/assets/index-abc.js`;
export const PART_FILE = `${ORIGIN}/assets/react-def.js`;
export const LOOK_FILE = `${ORIGIN}/assets/index-abc.css`;

export const BAR = "#0a0d13";
export const PANEL = "rgb(20, 26, 40)";

type Heard = (event: unknown) => void;

class Node {
  readonly children: Node[] = [];
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly heard = new Map<string, Heard>();
  readonly tag: string;
  onChange: () => void = () => undefined;
  textContent = "";
  isFocused = false;
  constructor(tag: string) {
    this.tag = tag;
  }
  get firstElementChild(): Node | null {
    return this.children[0] ?? null;
  }
  append(...nodes: Node[]): void {
    this.children.push(...nodes);
    this.onChange();
  }
  replaceChildren(...nodes: Node[]): void {
    this.children.splice(0, this.children.length, ...nodes);
    this.onChange();
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }
  addEventListener(type: string, run: Heard): void {
    this.heard.set(type, run);
  }
  focus(): void {
    this.isFocused = true;
  }
  click(): void {
    this.heard.get("click")?.({});
  }
}

class Script extends Node {
  readonly src: string;
  constructor(src: string) {
    super("script");
    this.src = src;
  }
}
class Sheet extends Node {
  media = "all";
  readonly sheet: object | null;
  constructor(sheet: object | null) {
    super("link");
    this.sheet = sheet;
  }
}
class Watcher {
  readonly run: (changes: readonly object[], watch: Watcher) => void;
  isOn = true;
  constructor(run: Watcher["run"]) {
    this.run = run;
  }
  observe(node: Node): void {
    node.onChange = () => {
      void Promise.resolve().then(() => {
        if (this.isOn) this.run([], this);
      });
    };
  }
  disconnect(): void {
    this.isOn = false;
  }
}
class FileError {
  readonly type = "error";
  readonly target: Node;
  constructor(target: Node) {
    this.target = target;
  }
}
class CodeError {
  readonly filename: string;
  constructor(filename: string) {
    this.filename = filename;
  }
}
class Rejection {
  readonly reason: unknown;
  constructor(reason: unknown) {
    this.reason = reason;
  }
}

export class Tab {
  readonly kept = new Map<string, string>();
  mode: "sound" | "refused" | "forgetful" = "sound";
  getItem(key: string): string | null {
    if (this.mode === "refused") throw new Error("mémoire refusée");
    return this.kept.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.mode === "refused") throw new Error("mémoire refusée");
    if (this.mode === "sound") this.kept.set(key, value);
  }
}

class Reserve {
  readonly files = new Map<string, Response>();
  keys(url: string): Promise<Request[]> {
    return Promise.resolve(this.files.has(url) ? [new Request(url)] : []);
  }
  match({ url }: Request): Promise<Response | undefined> {
    return Promise.resolve(this.files.get(url));
  }
  delete({ url }: Request): Promise<boolean> {
    return Promise.resolve(this.files.delete(url));
  }
  put({ url }: Request, file: Response): Promise<void> {
    this.files.set(url, file);
    return Promise.resolve();
  }
}

type Answer = () => Promise<Response>;
export const code = (text: string): Response =>
  new Response(text, { headers: { "content-type": "text/javascript" } });
export const page = (): Response =>
  new Response("<!doctype html>", { headers: { "content-type": "text/html" } });
export const cut: Answer = () => Promise.reject(new Error("réseau coupé"));
export const mute: Answer = () => new Promise(() => undefined);
export const after =
  (ms: number, file: () => Response): Answer =>
  () =>
    new Promise((resolve) => {
      setTimeout(() => {
        resolve(file());
      }, ms);
    });

function emptyDevice() {
  return {
    tab: new Tab(),
    storage: new Tab(),
    reserve: new Reserve(),
    address: new URL(ORIGIN),
    languages: ["fr-FR"] as readonly string[],
    site: (() => Promise.resolve(page())) as Answer,
    files: new Map<string, Answer>(),
    asked: [] as string[],
    caches: [] as string[],
  };
}

type Device = ReturnType<typeof emptyDevice>;

async function answer(device: Device, url: string, cache: string): Promise<Response> {
  device.asked.push(url);
  if (url === "/") return device.site();
  const kept = cache === "reload" ? undefined : device.reserve.files.get(url);
  if (kept !== undefined) return kept.clone();
  const fresh = await (device.files.get(url) ?? (() => Promise.resolve(code("neuf"))))();
  if (fresh.ok) device.reserve.files.set(url, fresh.clone());
  return fresh;
}

function gameFetch(device: Device) {
  return (url: string, { cache = "default", signal }: RequestInit) => {
    device.caches.push(cache);
    const stopped = new Promise<never>((_, reject) => {
      signal?.addEventListener("abort", () => {
        reject(new Error("demande coupée"));
      });
    });
    return Promise.race([answer(device, url, cache), stopped]);
  };
}

function placeOf(device: Device, seen: { reloads: number }) {
  const { address } = device;
  return {
    location: {
      origin: address.origin,
      pathname: address.pathname,
      search: address.search,
      get hash() {
        return address.hash;
      },
      reload: () => {
        seen.reloads += 1;
      },
    },
    history: {
      replaceState: (_: unknown, __: string, to: string) => {
        address.href = new URL(to, address).href;
      },
    },
  };
}

function visitWith(device: Device) {
  const root = new Node("div");
  const html = { lang: "fr" };
  const heard = new Map<string, Heard>();
  const seen = { reloads: 0, arrived: 0, files: new Set<string>() };
  const sheets = [new Sheet(null), new Sheet({})] as const;
  const bar = { content: BAR };
  const linked: Readonly<Record<string, readonly object[]>> = {
    "script[src]": [{ src: ENTRY_FILE }],
    'link[rel="modulepreload"],link[rel="stylesheet"]': [{ href: PART_FILE }, { href: LOOK_FILE }],
    'link[rel="stylesheet"]': sheets,
  };
  runInNewContext(emptyPageScript(), {
    ErrorEvent: CodeError,
    PromiseRejectionEvent: Rejection,
    HTMLScriptElement: Script,
    AbortController,
    setTimeout: globalThis.setTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    clearTimeout: globalThis.clearTimeout,
    MutationObserver: Watcher,
    getComputedStyle: () => ({ backgroundColor: PANEL }),
    ...placeOf(device, seen),
    sessionStorage: device.tab,
    localStorage: device.storage,
    navigator: { languages: device.languages },
    performance: {
      getEntriesByType: () => ({ length: seen.arrived }),
      getEntriesByName: (url: string) => (seen.files.has(url) ? [{}] : []),
    },
    caches: {
      keys: () => Promise.resolve(["o27-v3"]),
      open: () => Promise.resolve(device.reserve),
      match: (url: string) => Promise.resolve(device.reserve.files.get(url)),
    },
    fetch: gameFetch(device),
    addEventListener: (type: string, run: Heard) => heard.set(type, run),
    removeEventListener: (type: string) => heard.delete(type),
    document: {
      documentElement: html,
      getElementById: () => root,
      createElement: (tag: string) => new Node(tag),
      querySelector: () => bar,
      querySelectorAll: (selector: string) => linked[selector] ?? [],
    },
  });
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const tell = async (type: string, event: unknown): Promise<void> => {
    heard.get(type)?.(event);
    await wait(0);
  };
  return {
    seen,
    html,
    sheets,
    bar,
    wait,
    lostFile: (src = ENTRY_FILE) => tell("error", new FileError(new Script(src))),
    brokenCode: (from = PART_FILE) => tell("error", new CodeError(from)),
    rejected: (reason: unknown) => tell("unhandledrejection", new Rejection(reason)),
    open: () => {
      root.replaceChildren(new Node("main"));
    },
    close: () => {
      root.replaceChildren();
    },
    waitForLanguage: () => {
      root.dataset.waitsLanguage = "true";
    },
    texts: () => root.children[0]?.children.map(({ textContent }) => textContent),
    shown: () => root.children.map(({ tag, dataset }) => dataset.testid ?? tag),
    button: () => root.children[0]?.children.find(({ tag }) => tag === "button"),
  };
}

export function createDevice() {
  const device = emptyDevice();
  return { device, visit: () => visitWith(device) };
}
