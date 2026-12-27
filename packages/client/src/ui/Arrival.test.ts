import { BALANCE, SEASON_DAYS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FILM_FILES, FILM_HEIGHT, FILM_WIDTH } from "../game/arrivalFilm";
import type { Invited } from "../game/friendLink";
import { formatCount } from "../game/text";
import { Arrival } from "./Arrival";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const friends = (): Promise<Response> => new Promise(() => undefined);
const render = (lang: "fr" | "en" = "fr", invited: Invited | null = null): string =>
  renderToStaticMarkup(
    createElement(Arrival, {
      ...{ lang, suggested: "cobalt", onBorn: () => undefined, clock: () => 0 },
      ...{ store: { getInvited: () => invited }, community: { friends } },
    }),
  );

const lessMotion = (): void => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
};

const inside = (html: string, testId: string): string =>
  new RegExp(`data-testid="${testId}"[^>]*>(.*?)</(?:div|p|button)>`, "su").exec(html)?.[1] ?? "";

const titled = (html: string): string => {
  const id = /aria-labelledby="([^"]+)"/u.exec(html)?.[1] ?? "aucun";
  return new RegExp(`<h1[^>]*id="${id}"[^>]*>(.*?)</h1>`, "su").exec(html)?.[1] ?? "";
};

const words = (html: string): string => html.replace(/<[^>]*>/gu, "").trim();

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("l'arrivée, le film du jeu (ADR 0184)", () => {
  it("un seul geste, « C'est parti », et le bouton du son, éteint au départ", () => {
    const html = render();
    expect(html.match(/<button[^>]*class="button[ "]/gu)).toHaveLength(1);
    expect(inside(html, "arrival-descend")).toBe("C’est parti");
    expect(inside(render("en"), "arrival-descend")).toBe("Let’s go");
    expect(html).toMatch(/aria-label="Son" aria-pressed="false" data-testid="arrival-sound"/u);
    expect(html).not.toContain('data-testid="opening-start"');
    expect(html).not.toContain('data-testid="arrival-play"');
  });

  it("arrivé par un lien : tant que qui invite n'est pas connu, l'arrivée reste la même", () => {
    expect(render("fr", { code: "K7PM2Q", arrival: "near" })).toBe(render());
  });

  it("le film est muet, en boucle, dans la page, et la page ouverte ne le demande pas encore", () => {
    const video = /<video[^>]*>/u.exec(render())?.[0] ?? "";
    for (const mark of ["muted", "loop", "playsInline", 'tabindex="-1"'])
      expect(video.toLowerCase()).toContain(mark.toLowerCase());
    expect(video).toContain(`poster="${FILM_FILES.wait}"`);
    expect(video).not.toContain(" src=");
    expect(render()).not.toContain(FILM_FILES.film);
  });

  it("le film et ses textes passagers se taisent aux lecteurs d'écran ; tout son sens s'y lit", () => {
    const html = render();
    expect(html).toMatch(/class="film-screen" aria-hidden="true"/u);
    expect(html).toMatch(/class="film-step" aria-hidden="true"/u);
    expect(html).not.toContain("aria-live");
    const pitch = /class="voice-only" data-testid="film-pitch".*?<\/h1>/su.exec(html)?.[0] ?? "";
    expect(pitch.match(/<li>/gu)).toHaveLength(6);
    for (const said of ["Créez votre base", "Dominez le monde", "Gratuit", "Sans pay to win"])
      expect(pitch).toContain(said);
    expect(words(titled(html))).toBe(
      `Collectionnez et évoluez pour devenir l’APEX en ${String(SEASON_DAYS)} jours parmi les ${String(BALANCE.world.organisms - 1)} autres`,
    );
  });

  it("chaque promesse se lit à part, sans signe écrit par l'écran", () => {
    for (const promise of ["Gratuit", "Sans pay to win", "Protection de vos nuits"])
      expect(render()).toContain(`<p class="voice-only">${promise}</p>`);
  });

  it("la phrase de l'enjeu, le mot « LE » appuyé, le nombre de places du monde", () => {
    const places = (lang: "fr" | "en") => formatCount(BALANCE.world.organisms, lang);
    expect(inside(render(), "arrival-pitch")).toBe(
      `${places("fr")} joueurs qui ne veulent qu’une chose\u00a0: être <strong>LE</strong> plus fort.`,
    );
    expect(inside(render("en"), "arrival-pitch")).toBe(
      `${places("en")} players who want only one thing: to be <strong>THE</strong> strongest.`,
    );
  });

  it("est une fenêtre qui garde le focus (F-12)", () => {
    expect(render()).toMatch(/role="dialog"[^>]*aria-modal="true"/u);
  });
});

describe("l'arrivée sans film", () => {
  it("une image, les six étapes, la phrase entière et le bouton ; ni vidéo, ni bouton du son", () => {
    lessMotion();
    const html = render();
    expect(html).not.toContain("<video");
    expect(html).not.toContain('data-testid="arrival-sound"');
    expect(html).not.toContain('data-testid="arrival-play"');
    expect(html).toContain(`class="film-picture" src="${FILM_FILES.still}"`);
    expect(html).toMatch(/class="film-pitch" data-testid="film-pitch"/u);
    expect(html.match(/<li>/gu)).toHaveLength(6);
    expect(words(titled(html))).toContain("pour devenir l’APEX");
    expect(inside(html, "arrival-descend")).toBe("C’est parti");
  });

  it.each([{ saveData: true }, { effectiveType: "3g" }])(
    "données économisées ou réseau faible : l'image d'attente, avec son décalage, sans bouton",
    (connection) => {
      vi.stubGlobal("navigator", { connection });
      expect(render()).toContain(`class="film-picture is-wait" src="${FILM_FILES.wait}"`);
      expect(render()).not.toContain('data-testid="arrival-play"');
    },
  );
});

describe("les feuilles de l'arrivée", () => {
  const sheet = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");
  const css = ["Arrival", "ArrivalFilm", "FilmPitch"]
    .map((name) => sheet(`./${name}.css`))
    .join("\n");
  const film = sheet("./ArrivalFilm.css");
  const within = (media: string): string =>
    film.split(`\n@media ${media} {`)[1]?.split("\n}\n")[0] ?? "";
  const rule = (selector: string): string => css.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";

  it("sous l'arrivée, la cellule est cachée : sa boucle s'arrête (F-16)", () => {
    expect(rule(".page:has(> .arrival-veil) > .cell-stage")).toContain("visibility: hidden;");
  });

  it("la taille du film n'est écrite qu'une fois", () => {
    expect(css).not.toMatch(/\b720\b|6 \/ 13/u);
    expect(rule(".film-title span")).toContain("var(--film-size) * var(--film-fit, 1) * 100cqw");
    expect(css).toContain("width: calc(var(--film-height) * var(--film-shape));");
    expect(render()).toContain(`style="--film-shape:${String(FILM_WIDTH / FILM_HEIGHT)}"`);
  });

  it("l'image d'attente a son propre décalage, remis à zéro sur deux colonnes", () => {
    expect(rule(".is-still .is-wait")).toContain("margin-top: -42%;");
    const after = css.slice(css.indexOf("\n.is-still .is-wait {"));
    expect(after).toMatch(/\.is-still \.film-picture \{\s*height: 100%;\s*margin-top: 0;/u);
    expect(after).not.toContain("margin-top: -62%;");
  });

  it("le rang d'une étape a son voile au téléphone (G-56)", () => {
    expect(rule(".film-screen::before")).toContain("background: var(--film-dusk);");
    const wide = css.split("@media (min-width: 768px), (min-width: 540px)")[1] ?? "";
    expect(wide).toMatch(/\.film-screen::before,[^{]*\{\s*content: none;/u);
  });

  it("le bouton « lecture » tient dans la place libre, au-dessus des étapes ; sur l'image, en large", () => {
    const room = rule(".film-ask");
    for (const line of ["display: grid;", "flex: 1;", "place-items: center;"])
      expect(room).toContain(line);
    expect(css).toMatch(/\.film-screen,\s*\.film-ask \{\s*grid-area: 1 \/ 1;/u);
    expect(rule(".film-screen.is-away")).toContain("opacity: 0;");
  });

  it("fenêtre basse et étroite : « lecture » se range à droite des étapes et les suit (F-10, G-44)", () => {
    const low = within("(max-height: 540px) and (max-width: 539px)");
    expect(low).toMatch(/\.film-ask \{\s*inset: var\(--space-5\) [^;]*auto auto;/u);
    expect(low).toContain("height: 0;");
    expect(low).toMatch(/\.film-ask ~ \.film-words \.film-steps \{\s*align-self: flex-start;/u);
    expect(low).not.toContain("bottom:");
  });

  it("invité : tout commence sous le bandeau, dont la place est gardée d'avance", () => {
    expect(rule(".film.is-invited")).toContain("padding-top: var(--banner-room);");
    expect(film).not.toContain(".invited-by");
  });

  it("invité, téléphone couché : les textes commencent sous le bandeau", () => {
    const flat = within("(max-height: 540px) and (orientation: landscape) and (min-width: 540px)");
    expect(flat).toMatch(/\.is-invited \.film-words \{\s*padding-top: var\(--banner-room\);/u);
  });

  it("le bandeau garde sa largeur quand le film part : la place du son y est toujours libre (G-51)", () => {
    const banner = sheet("./InvitedBy.css");
    expect(banner).toMatch(/padding: [^;]*safe-area-inset-right\)\) \+ var\(--touch\) \+/u);
    expect(banner.match(/padding/gu)).toHaveLength(1);
  });

  it("téléphone court : les étapes ont leur voile, qui suit le texte (G-56)", () => {
    const short = within(
      "(max-height: 600px) and (orientation: portrait), (max-height: 600px) and (max-width: 539px)",
    );
    expect(short).toMatch(
      /\.is-still \.film-words \{\s*margin-top: calc\(-1 \* var\(--space-6\)\);\s*padding-top: var\(--space-6\);\s*background: var\(--film-rise\);/u,
    );
  });

  it("les couches viennent des jetons (F-08)", () => {
    for (const layers of [css, sheet("./InvitedBy.css")])
      expect(layers).not.toMatch(/z-index: (?!var\(--layer-)/u);
    expect(rule(".film-ask")).toContain("z-index: var(--layer-film-front);");
  });

  it("sans clavier, aucun contour de focus ; au clavier, celui de la charte (F-11)", () => {
    expect(rule(".film:not(.has-keys) :focus-visible")).toContain("outline: none;");
    const ring = rule(".film.has-keys :focus");
    expect(ring).toContain("outline: 2px solid var(--accent);");
    expect(ring).toContain("outline-offset: 2px;");
  });

  it("« C'est parti » devient blanc en `--dur-appear`, par la seule opacité, son texte toujours là (G-54)", () => {
    expect(rule(".film-go:not(.button-quiet)")).toContain(
      "animation: film-go-white var(--dur-appear) var(--ease-enter);",
    );
    expect(/@keyframes film-go-white \{\s*from \{([^}]*)\}\s*\}/u.exec(css)?.[1]?.trim()).toBe(
      "opacity: 0.5;",
    );
    expect(css).not.toMatch(/\.film-go[^{]*::(?:after|before)/u);
    expect(render()).not.toContain("data-label");
  });

  it("le bouton du son actif a l'état de la charte (G-07)", () => {
    const pressed = rule('.film-sound[aria-pressed="true"]');
    expect(pressed).toContain("background: var(--raised);");
    expect(pressed).toContain("color: var(--accent);");
  });

  it("leurs couleurs, leurs dégradés et leurs durées viennent des jetons", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl\(|gradient\(/iu);
    expect(css).toContain("var(--dur-descent)");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).not.toMatch(/box-shadow|drop-shadow|text-shadow/u);
  });
});
