import type * as React from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FILM_FILES } from "../game/arrivalFilm";
import type { FilmShown } from "../game/filmPlayer";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { ArrivalFilm } from "./ArrivalFilm";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const quiet = () => () => undefined;

const held = vi.hoisted(() => ({ calm: (): void => undefined }));

vi.mock("../game/filmStage", () => ({
  filmFits: () => true,
  filmStage: (tell: (shown: FilmShown) => void) => ({
    page: { hidden: false, addEventListener: quiet, removeEventListener: quiet },
    whenCalm: (run: () => void) => {
      held.calm = run;
      return () => undefined;
    },
    everySecond: quiet,
    onLessMotion: quiet,
    nextFrame: () => 1,
    dropFrame: () => undefined,
    note: () => undefined,
    tell,
  }),
}));

function phoneSavingPower() {
  const video = {
    ...{ src: "", muted: false, paused: true, currentTime: 0, touched: false, plays: 0 },
    play(): Promise<void> {
      video.plays += 1;
      if (!video.touched)
        return Promise.reject(Object.assign(new Error("non"), { name: "NotAllowedError" }));
      video.paused = false;
      return Promise.resolve();
    },
    pause: () => undefined,
    load: () => undefined,
    removeAttribute: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  return video;
}

type Node = ReactElement<Record<string, unknown>>;

const marked = (tree: unknown, testId: string): Node | undefined =>
  (walk(tree) as Node[]).find(
    ({ props }) => props["testId"] === testId || props["data-testid"] === testId,
  );

function openPage(lang: "fr" | "en" = "fr") {
  const video = phoneSavingPower();
  const go = { focus: vi.fn() };
  const page = mountLive(
    ArrivalFilm,
    { lang, titleId: "titre", onDescend: () => undefined },
    (tree) => {
      for (const { props } of walk(tree) as Node[]) {
        if ("video" in props) (props["video"] as RefObject<unknown>).current = video;
        if (props["data-testid"] === "arrival-descend")
          (props["ref"] as RefObject<unknown>).current = go;
      }
    },
  );
  const html = (): string => renderToStaticMarkup(page.tree() as ReactNode);
  const touchPlay = (): void => {
    video.touched = true;
    (marked(page.tree(), "arrival-play")?.props["onClick"] as () => void)();
    video.touched = false;
  };
  return { page, video, go, html, touchPlay };
}

beforeEach(() => {
  vi.stubGlobal("document", { activeElement: null });
});

describe("le film refusé par un iPhone en économie d'énergie", () => {
  async function asking(lang: "fr" | "en" = "fr") {
    const opened = openPage(lang);
    held.calm();
    await answersIn();
    opened.page.tree();
    return opened;
  }

  it("la page sans film, entière, avec un seul bouton de plus, nommé dans les deux langues", async () => {
    const { html } = await asking();
    expect(html()).toContain('class="film is-still"');
    expect(html()).toContain(`class="film-picture is-wait" src="${FILM_FILES.wait}"`);
    expect(html()).toMatch(/class="film-pitch" data-testid="film-pitch"/u);
    expect(html().match(/<li>/gu)).toHaveLength(6);
    expect(html()).not.toContain('data-testid="arrival-sound"');
    expect(html()).toMatch(
      /<button[^>]*aria-label="Lancer le film"[^>]*data-testid="arrival-play"/u,
    );
    expect(html()).toContain('data-icon="play"');
    expect(html().match(/<button/gu)).toHaveLength(2);
    expect((await asking("en")).html()).toContain('aria-label="Play the film"');
  });

  it("la vidéo est déjà là, muette, dans la page, cachée aux yeux comme aux lecteurs d'écran", async () => {
    const { html } = await asking();
    expect(html()).toMatch(
      /class="film-screen is-away" aria-hidden="true"><video[^>]*playsInline/iu,
    );
  });

  it("« C'est parti » reçoit le focus au refus, et le garde quand le bouton s'en va", async () => {
    const { go, touchPlay } = await asking();
    expect(go.focus).toHaveBeenCalledTimes(1);
    touchPlay();
    expect(go.focus).toHaveBeenCalledTimes(2);
  });

  it("un toucher lance la même vidéo dans le geste ; la page devient l'écran du film", async () => {
    const { page, video, html, touchPlay } = await asking();
    touchPlay();
    expect([video.paused, video.plays]).toEqual([false, 2]);
    await answersIn();
    expect(html()).toContain('class="film"');
    expect(html()).toContain('class="film-screen" aria-hidden="true"');
    expect(html()).not.toContain('data-testid="arrival-play"');
    expect(html()).toContain('data-testid="arrival-sound"');
    expect(marked(page.tree(), "arrival-descend")).toBeDefined();
  });
});
