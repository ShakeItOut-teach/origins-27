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
const LOOK_FILE = `${ORIGIN}/assets/index-abc.css`;

type Heard = (event: unknown) => void;

class Node {
  readonly children: Node[] = [];
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly heard = new Map<string, Heard>();
  readonly tag: string;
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

function emptyDevice() {
  return {
    tab: new Tab(),
    storage: new Tab(),
    reserve: new Reserve(),
    languages: ["fr-FR"] as readonly string[],
    site: (() => Promise.resolve(page())) as Answer,
    files: new Map<string, Answer>(),
    asked: [] as string[],
    caches: [] as string[],
  };
}

type Device = ReturnType<typeof emptyDevice>;

async function answer(device: Device, url: string): Promise<Response> {
  device.asked.push(url);
  if (url === "/") return device.site();
  const kept = device.reserve.files.get(url);
  if (kept !== undefined) return kept.clone();
  const fresh = await (device.files.get(url) ?? (() => Promise.resolve(code("neuf"))))();
  if (fresh.ok) device.reserve.files.set(url, fresh.clone());
  return fresh;
}

function visitWith(device: Device) {
  const root = new Node("div");
  const html = { lang: "fr" };
  const heard = new Map<string, Heard>();
  const seen = { reloads: 0, arrived: 0 };
  const linked: Readonly<Record<string, readonly object[]>> = {
    "script[src]": [{ src: ENTRY_FILE }],
    'link[rel="modulepreload"],link[rel="stylesheet"]': [{ href: PART_FILE }, { href: LOOK_FILE }],
  };
  runInNewContext(emptyPageScript(), {
    ErrorEvent: CodeError,
    PromiseRejectionEvent: Rejection,
    HTMLScriptElement: Script,
    AbortController,
    setTimeout: globalThis.setTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    sessionStorage: device.tab,
    localStorage: device.storage,
    navigator: { languages: device.languages },
    performance: { getEntriesByType: () => ({ length: seen.arrived }) },
    location: {
      reload: () => {
        seen.reloads += 1;
      },
    },
    caches: {
      keys: () => Promise.resolve(["o27-v3"]),
      open: () => Promise.resolve(device.reserve),
      match: (url: string) => Promise.resolve(device.reserve.files.get(url)),
    },
    fetch: (url: string, { cache = "default" }: RequestInit) => {
      device.caches.push(cache);
      return answer(device, url);
    },
    addEventListener: (type: string, run: Heard) => heard.set(type, run),
    removeEventListener: (type: string) => heard.delete(type),
    document: {
      documentElement: html,
      getElementById: () => root,
      createElement: (tag: string) => new Node(tag),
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
    wait,
    lostFile: (src = ENTRY_FILE) => tell("error", new FileError(new Script(src))),
    brokenCode: (from = PART_FILE) => tell("error", new CodeError(from)),
    rejected: (reason: unknown) => tell("unhandledrejection", new Rejection(reason)),
    open: () => {
      root.children.splice(0, root.children.length, new Node("main"));
    },
    close: () => {
      root.children.splice(0);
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
