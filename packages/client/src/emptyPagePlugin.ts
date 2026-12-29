import { minifySync } from "vite";
import type { Plugin } from "vite";
import { enDisplay } from "../../data/src/i18n/en/display";
import { frDisplay } from "../../data/src/i18n/fr/display";
import { EMPTY_PAGE_PARTS, guardEmptyPage } from "./emptyPage";
import type { EmptyPageSetup, EmptyPageWords } from "./emptyPage";
import { CALL_MS } from "./game/callTime";
import {
  EMPTY_PAGE_MARKS_KEY,
  EMPTY_PAGE_MARKS_MAX,
  EMPTY_PAGE_RELOADED_KEY,
  RELOADED_MARK,
  SHOWN_MARK,
} from "./game/emptyPageKeys";

interface Built {
  readonly type: string;
  readonly fileName: string;
  readonly source?: string | Uint8Array;
}

const wordsOf = (texts: typeof frDisplay | typeof enDisplay): EmptyPageWords => ({
  title: texts["late.title"],
  text: texts["late.text"],
  retry: texts["action.retry"],
  wait: texts["late.wait"],
});

export const EMPTY_PAGE_SETUP: EmptyPageSetup = {
  words: { fr: wordsOf(frDisplay), en: wordsOf(enDisplay) },
  langKey: "o27.langue",
  reloadedKey: EMPTY_PAGE_RELOADED_KEY,
  marksKey: EMPTY_PAGE_MARKS_KEY,
  marksMax: EMPTY_PAGE_MARKS_MAX,
  reloadedMark: RELOADED_MARK,
  shownMark: SHOWN_MARK,
  quietSeconds: 15,
  answerMs: CALL_MS,
  renewMs: 30_000,
};

export function emptyPageScript(): string {
  const parts = EMPTY_PAGE_PARTS.map(String).join("\n");
  const start = `${guardEmptyPage.name}(${JSON.stringify(EMPTY_PAGE_SETUP)});`;
  return `(() => {\n${parts}\n${start}\n})();`;
}

const LOOK = ["body", ".crash", ".crash-title", ".crash-text", ".button"];

export function emptyPageLook(css: string): string {
  const rules = new Map<string, string>();
  for (const [, selector = "", body = ""] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    if (!rules.has(selector)) rules.set(selector, body);
  const tokens = new Map<string, string>();
  for (const [, name = "", value = ""] of css.matchAll(/(--[\w-]+):([^;{}]+)/g))
    if (!tokens.has(name)) tokens.set(name, value);
  const plain = (text: string): string =>
    text.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      const value = tokens.get(name);
      if (value === undefined) throw new Error(`jeton introuvable : ${name}`);
      return plain(value);
    });
  return LOOK.map((selector) => {
    const body = rules.get(selector);
    if (body === undefined) throw new Error(`style introuvable : ${selector}`);
    return `${selector}{${plain(body)}}`;
  }).join("");
}

export function stylesOf(html: string, bundle: Readonly<Record<string, Built>>): string {
  return Object.values(bundle)
    .filter(({ fileName }) => fileName.endsWith(".css") && html.includes(fileName))
    .map(({ source }) => (typeof source === "string" ? source : new TextDecoder().decode(source)))
    .join("\n");
}

const ENTRY = '<script type="module"';

export function withEmptyPage(html: string, script: string, look: string): string {
  if (!html.includes(ENTRY)) throw new Error("script d'entrée introuvable");
  const added = `<style data-empty-page>${look}</style>\n    <script data-empty-page>${script}</script>`;
  return html.replace(ENTRY, () => `${added}\n    ${ENTRY}`);
}

export function emptyPage(): Plugin {
  return {
    name: "o27-empty-page",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: (html, { bundle }) => {
        const { code } = minifySync("empty-page.js", emptyPageScript());
        return withEmptyPage(html, code.trim(), emptyPageLook(stylesOf(html, bundle ?? {})));
      },
    },
  };
}
