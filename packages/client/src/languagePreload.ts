import type { Plugin } from "vite";

interface Built {
  readonly type: string;
  readonly fileName: string;
  readonly facadeModuleId?: string | null;
}

export interface LanguageFiles {
  readonly fr: string;
  readonly en: string;
}

export function languageFiles(bundle: Readonly<Record<string, Built>>): LanguageFiles {
  const file = (lang: "fr" | "en"): string => {
    const found = Object.values(bundle).find(
      ({ type, facadeModuleId }) =>
        type === "chunk" &&
        (facadeModuleId ?? "").replaceAll("\\", "/").endsWith(`/data/src/texts-${lang}.ts`),
    );
    if (found === undefined) throw new Error(`fichier de la langue introuvable : ${lang}`);
    return `/${found.fileName}`;
  };
  return { fr: file("fr"), en: file("en") };
}

export const preloadScript = (files: LanguageFiles): string => `(() => {
  let kept = null;
  try {
    kept = localStorage.getItem("o27.langue");
  } catch {
    kept = null;
  }
  const device = (navigator.languages[0] ?? "").toLowerCase().startsWith("fr") ? "fr" : "en";
  const link = document.createElement("link");
  link.rel = "modulepreload";
  link.crossOrigin = "";
  link.href = ${JSON.stringify(files)}[kept === "fr" || kept === "en" ? kept : device];
  document.head.append(link);
})();`;

const ENTRY = '<script type="module"';

export function withPreload(html: string, files: LanguageFiles): string {
  if (!html.includes(ENTRY)) throw new Error("script d'entrée introuvable");
  return html.replace(
    ENTRY,
    () => `<script data-language>${preloadScript(files)}</script>\n    ${ENTRY}`,
  );
}

export function languagePreload(): Plugin {
  return {
    name: "o27-language-preload",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: (html, { bundle }) => withPreload(html, languageFiles(bundle ?? {})),
    },
  };
}
