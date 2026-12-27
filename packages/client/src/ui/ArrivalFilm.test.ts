import type * as React from "react";
import { createElement } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FILM_FILES } from "../game/arrivalFilm";
import type { FilmShown } from "../game/filmPlayer";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { musicHeld } from "../game/musicHold";
import { ArrivalFilm } from "./ArrivalFilm";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const quiet = () => () => undefined;

const held = vi.hoisted(() => ({
  fits: true,
  calm: (): void => undefined,
  lessMotion: (): void => undefined,
  frame: (): void => undefined,
  second: (): void => undefined,
}));

vi.mock("../game/filmStage", () => ({
  filmFits: () => held.fits,
  filmStage: (tell: (shown: FilmShown) => void) => ({
    page: { hidden: false, addEventListener: quiet, removeEventListener: quiet },
    whenCalm: (run: () => void) => {
      held.calm = run;
      return () => undefined;
    },
    everySecond: (run: () => void) => {
      held.second = run;
      return () => undefined;
    },
    onLessMotion: (run: () => void) => {
      held.lessMotion = run;
      return () => undefined;
    },
    nextFrame: (run: () => void) => {
      held.frame = run;
      return 1;
    },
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

const opened: { readonly unmount: () => void }[] = [];

function openPage(lang: "fr" | "en" = "fr", top?: ReactNode) {
  const video = phoneSavingPower();
  const go = { focus: vi.fn() };
  const play = { focus: vi.fn() };
  const onDescend = vi.fn();
  const page = mountLive(ArrivalFilm, { lang, titleId: "titre", top, onDescend }, (tree) => {
    for (const { props } of walk(tree) as Node[]) {
      if ("video" in props) (props["video"] as RefObject<unknown>).current = video;
      if (props["data-testid"] === "arrival-descend")
        (props["ref"] as RefObject<unknown>).current = go;
      if (props["testId"] === "arrival-play") (props["ref"] as RefObject<unknown>).current = play;
    }
  });
  opened.push(page);
  const html = (): string => renderToStaticMarkup(page.tree() as ReactNode);
  const touchPlay = (): void => {
    video.touched = true;
    (marked(page.tree(), "arrival-play")?.props["onClick"] as () => void)();
    video.touched = false;
  };
  const filmAt = (seconds: number): void => {
    video.currentTime = seconds;
    held.frame();
  };
  return { page, video, go, play, onDescend, html, touchPlay, filmAt };
}

async function asking(lang: "fr" | "en" = "fr", top?: ReactNode) {
  const stage = openPage(lang, top);
  held.calm();
  await answersIn();
  stage.page.tree();
  return stage;
}

const pointer = (kind: "coarse" | "fine"): void => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === `(pointer: ${kind})` }));
};

beforeEach(() => {
  held.fits = true;
  pointer("coarse");
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => {
  for (const page of opened.splice(0)) page.unmount();
});

describe("le film refusé par un iPhone en économie d'énergie", () => {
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

  it("le bouton « lecture » reçoit le focus au refus ; touché, il le rend à « C'est parti »", async () => {
    const { go, play, touchPlay } = await asking();
    expect([play.focus.mock.calls.length, go.focus.mock.calls.length]).toEqual([1, 0]);
    touchPlay();
    expect([play.focus.mock.calls.length, go.focus.mock.calls.length]).toEqual([1, 1]);
  });

  it("le toucher refusé lui aussi : le focus revient au bouton « lecture »", async () => {
    const { page, go, play } = await asking();
    (marked(page.tree(), "arrival-play")?.props["onClick"] as () => void)();
    await answersIn();
    page.tree();
    const [last, before] = [play, go].map(({ focus }) => focus.mock.invocationCallOrder.at(-1));
    expect(last).toBeGreaterThan(before ?? Infinity);
  });

  it("le film déjà vu puis refusé au retour : le focus reste au bouton blanc, « C'est parti »", async () => {
    const { page, video, go, play, touchPlay, filmAt } = await asking();
    touchPlay();
    await answersIn();
    filmAt(60);
    page.tree();
    go.focus.mockClear();
    play.focus.mockClear();
    video.paused = true;
    held.second();
    await answersIn();
    page.tree();
    expect(marked(page.tree(), "arrival-play")).toBeDefined();
    expect([play.focus.mock.calls.length, go.focus.mock.calls.length]).toEqual([0, 1]);
  });

  it("le bouton « lecture » parti sans être touché, « C'est parti » reprend le focus", async () => {
    const { page, go } = await asking();
    held.lessMotion();
    expect(marked(page.tree(), "arrival-play")).toBeUndefined();
    expect(go.focus).toHaveBeenCalledTimes(1);
  });

  it("invité, la place du bandeau est gardée dès le refus, avant qu'il paraisse", async () => {
    const banner = createElement(() => null);
    expect((await asking("fr", banner)).html()).toContain('class="film is-invited is-still"');
    for (const nobody of [undefined, false])
      expect((await asking("fr", nobody)).html()).toContain('class="film is-still"');
  });

  it("la musique du jeu se tait pendant l'attente du toucher, et revient quand l'écran s'en va", async () => {
    expect(musicHeld()).toBe(false);
    const { page } = await asking();
    expect(marked(page.tree(), "arrival-play")).toBeDefined();
    expect(musicHeld()).toBe(true);
    page.unmount();
    expect(musicHeld()).toBe(false);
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

describe("« lecture » touché : l'attente et l'échec se voient (F-05, G-12)", () => {
  const TEXTS = [
    [
      "fr",
      "Le film arrive…",
      "Le film n’est pas venu. Vous pouvez réessayer, ou continuer.",
      "500 joueurs",
    ],
    [
      "en",
      "The film is coming…",
      "The film didn’t come. You can try again, or carry on.",
      "500 players",
    ],
  ] as const;
  const said = (html: string): string | undefined =>
    /<p[^>]*role="status"[^>]*>(.*?)<\/p>/u.exec(html)?.[1];
  const seen = (html: string, testId: string): string =>
    new RegExp(`<p[^>]*data-testid="${testId}"[^>]*>(.*?)</p>`, "su")
      .exec(html)?.[1]
      ?.replace(/<[^>]*>/gu, "") ?? "";

  it.each(TEXTS)(
    "touché, l'écran dit que le film arrive, puis qu'il n'est pas venu (%s)",
    async (lang, coming, missed, stake) => {
      const { html, page, touchPlay, filmAt } = await asking(lang);
      expect(said(html())).toBe("");
      expect(seen(html(), "arrival-pitch")).toContain(stake);

      touchPlay();
      await answersIn();
      expect([said(html()), seen(html(), "film-step")]).toEqual([coming, coming]);
      for (let second = 0; second < 9; second += 1) held.second();
      page.tree();
      expect(html()).toContain('data-testid="arrival-play"');
      expect([said(html()), seen(html(), "arrival-pitch")]).toEqual([missed, missed]);

      touchPlay();
      await answersIn();
      expect(said(html())).toBe(coming);
      filmAt(0.1);
      expect([said(html()), seen(html(), "film-step")]).toEqual(["", ""]);
      expect(seen(html(), "arrival-pitch")).toContain(stake);
    },
  );

  it("le film qui part seul n'annonce rien", () => {
    const { html } = openPage();
    held.calm();
    expect([said(html()), seen(html(), "film-step")]).toEqual(["", ""]);
  });
});

describe("« C'est parti », sombre tant que le film n'a pas été vu jusqu'au bout", () => {
  type Stage = ReturnType<typeof openPage>;
  const goOf = ({ page }: Stage): Record<string, unknown> =>
    marked(page.tree(), "arrival-descend")?.props ?? {};
  const isDark = (stage: Stage): boolean =>
    String(goOf(stage)["className"]).split(" ").includes("button-quiet");
  const playIsWhite = ({ page }: Stage): boolean =>
    String(marked(page.tree(), "arrival-play")?.props["className"]).includes("is-white");

  async function playing(lang: "fr" | "en" = "fr"): Promise<Stage> {
    const stage = await asking(lang);
    stage.touchPlay();
    await answersIn();
    return stage;
  }

  it("sombre pendant l'attente, où seul le bouton « lecture » est blanc", async () => {
    const stage = await asking();
    expect([isDark(stage), playIsWhite(stage)]).toEqual([true, true]);
  });

  it("sombre avant et pendant la lecture, blanc à la fin, blanc encore quand le film recommence", async () => {
    expect(isDark(openPage())).toBe(true);
    const stage = await playing();
    for (const [second, dark] of [
      [7, true],
      [58, true],
      [60, false],
      [63.2, false],
      [7, false],
    ] as const) {
      stage.filmAt(second);
      expect([second, isDark(stage)]).toEqual([second, dark]);
    }
  });

  it("vu une fois, puis refusé au retour : il reste blanc, et le bouton « lecture » ne l'est plus", async () => {
    const stage = await playing();
    stage.filmAt(60);
    stage.video.paused = true;
    held.second();
    await answersIn();
    expect([isDark(stage), playIsWhite(stage)]).toEqual([false, false]);
  });

  it("blanc tout de suite quand il n'y a pas de film à voir", () => {
    held.fits = false;
    expect(isDark(openPage())).toBe(false);
  });

  it("blanc dès que le film laisse la place, pendant la lecture comme pendant l'attente", async () => {
    for (const open of [playing, asking]) {
      const stage = await open();
      expect(isDark(stage)).toBe(true);
      held.lessMotion();
      expect(isDark(stage)).toBe(false);
    }
  });

  it("sombre ou blanc, il se touche et mène à la suite, dans les deux langues", async () => {
    for (const [lang, text] of [
      ["fr", "C’est parti"],
      ["en", "Let’s go"],
    ] as const) {
      const waiting = await asking(lang);
      const shown = await playing(lang);
      shown.filmAt(7);
      const over = await playing(lang);
      over.filmAt(60);
      for (const stage of [waiting, shown, over]) {
        const { disabled, onClick } = goOf(stage);
        expect(disabled).toBeUndefined();
        expect(goOf(stage)["aria-disabled"]).toBeUndefined();
        expect(stage.html()).toMatch(
          new RegExp(`data-testid="arrival-descend"[^>]*>${text}<`, "u"),
        );
        (onClick as () => void)();
        expect(stage.onDescend).toHaveBeenCalledTimes(1);
      }
    }
  });
});

describe("au doigt, le contour du focus attend la première touche du clavier", () => {
  type Stage = ReturnType<typeof openPage>;
  const ringed = ({ page }: Stage): boolean =>
    String((page.tree() as Node).props["className"])
      .split(" ")
      .includes("has-keys");
  const focuses = ({ play, go }: Stage): number[] =>
    [play, go].map(({ focus }) => focus.mock.calls.length);

  async function playing(): Promise<Stage> {
    const stage = await asking();
    stage.touchPlay();
    await answersIn();
    stage.page.tree();
    return stage;
  }

  it.each([
    ["« lecture », pendant l'attente", asking],
    ["« C'est parti », pendant le film", playing],
  ])("%s : une touche le montre, sans bouger le focus ; le doigt l'efface", async (_, open) => {
    const stage = await open();
    const before = focuses(stage);
    expect(ringed(stage)).toBe(false);
    window.dispatchEvent(new Event("keydown"));
    expect(ringed(stage)).toBe(true);
    window.dispatchEvent(new Event("pointerdown"));
    expect(ringed(stage)).toBe(false);
    expect(focuses(stage)).toEqual(before);
  });

  it("à l'ordinateur, le contour est là dès l'arrivée ; un clic l'efface (F-11)", () => {
    pointer("fine");
    const stage = openPage();
    expect(ringed(stage)).toBe(true);
    window.dispatchEvent(new Event("pointerdown"));
    expect(ringed(stage)).toBe(false);
  });

  it("« C'est parti » tout seul, sans film, l'attend aussi", () => {
    held.fits = false;
    const stage = openPage();
    stage.page.tree();
    expect(ringed(stage)).toBe(false);
    window.dispatchEvent(new Event("keydown"));
    expect(ringed(stage)).toBe(true);
  });
});
