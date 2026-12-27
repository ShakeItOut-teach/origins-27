import type { Gesture } from "@o27/data";
import { FILM_FILES, FILM_LAST_MOMENT, filmMomentAt } from "./arrivalFilm";
import { recordCrash } from "./crash";
import { onPageShown } from "./pageVisibility";
import type { VisiblePage } from "./pageVisibility";

export const FILM_PATIENCE_SECONDS = 8;

export interface FilmVideo {
  src: string;
  muted: boolean;
  readonly paused: boolean;
  readonly currentTime: number;
  readonly play: () => Promise<void>;
  readonly pause: () => void;
  readonly load: () => void;
  readonly removeAttribute: (name: "src") => void;
  readonly addEventListener: (type: "error", listener: () => void) => void;
  readonly removeEventListener: (type: "error", listener: () => void) => void;
}

export interface FilmShown {
  readonly still: boolean;
  readonly asks: boolean;
  readonly waits: boolean;
  readonly failed: boolean;
  readonly seen: boolean;
  readonly moment: number | null;
  readonly lit: boolean;
  readonly sound: boolean;
}

export const FILM_START: FilmShown = {
  still: false,
  asks: false,
  waits: false,
  failed: false,
  seen: false,
  moment: null,
  lit: false,
  sound: false,
};
export const FILM_STILL: FilmShown = { ...FILM_START, still: true };

export interface FilmStage {
  readonly page: VisiblePage;
  readonly whenCalm: (run: () => void) => () => void;
  readonly nextFrame: (run: () => void) => number;
  readonly dropFrame: (id: number) => void;
  readonly everySecond: (run: () => void) => () => void;
  readonly onLessMotion: (run: () => void) => () => void;
  readonly note: (gesture: Gesture) => void;
  readonly tell: (shown: FilmShown) => void;
}

export interface FilmControl {
  readonly start: () => void;
  readonly toggleSound: () => void;
  readonly stop: () => void;
}

function isWeak(connection: unknown): boolean {
  if (typeof connection !== "object" || connection === null) return false;
  if (Reflect.get(connection, "saveData") === true) return true;
  return /2g|3g/u.test(String(Reflect.get(connection, "effectiveType")));
}

export function mayPlayFilm(connection: unknown, lessMotion: boolean): boolean {
  return !lessMotion && !isWeak(connection);
}

export function stillPicture(tried: boolean, connection: unknown): string {
  return tried || isWeak(connection) ? FILM_FILES.wait : FILM_FILES.still;
}

const isNamed = (error: unknown, name: string): boolean =>
  error instanceof Error && error.name === name;

class FilmPlayer implements FilmControl {
  private shown = FILM_START;
  private ready = false;
  private over = false;
  private frame: number | null = null;
  private lastTime = 0;
  private touchedAt = 0;
  private quietSeconds = 0;
  private readonly noted = new Set<Gesture>();
  private readonly leave: readonly (() => void)[];
  private readonly video: FilmVideo;
  private readonly stage: FilmStage;

  constructor(video: FilmVideo, stage: FilmStage) {
    this.video = video;
    this.stage = stage;
    video.muted = true;
    video.addEventListener("error", this.fail);
    this.leave = [
      stage.whenCalm(this.begin),
      stage.everySecond(this.watch),
      stage.onLessMotion(this.freeze),
      onPageShown(stage.page, this.follow),
    ];
  }

  readonly start = (): void => {
    if (this.over || !this.shown.asks) return;
    this.quietSeconds = 0;
    this.touchedAt = this.video.currentTime;
    this.play();
    this.noteOnce("arriveFilmTouch");
    this.show({ asks: false, waits: true, failed: false });
  };

  readonly toggleSound = (): void => {
    if (this.over) return;
    this.video.muted = !this.video.muted;
    if (!this.video.muted) this.noteOnce("arriveFilmSound");
    this.show({ sound: !this.video.muted });
    if (this.video.paused) this.play();
  };

  readonly stop = (): void => {
    if (this.over) return;
    this.over = true;
    this.dropFrame();
    for (const leave of this.leave) leave();
    this.video.removeEventListener("error", this.fail);
    this.video.pause();
    this.empty();
  };

  private readonly begin = (): void => {
    this.ready = true;
    this.quietSeconds = 0;
    this.play();
  };

  private play(): void {
    if (!this.ready || this.stage.page.hidden) return;
    if (this.video.src === "") this.video.src = FILM_FILES.film;
    this.frame ??= this.stage.nextFrame(this.read);
    this.video.play().catch(this.refused);
  }

  private readonly refused = (error: unknown): void => {
    if (this.over || isNamed(error, "AbortError")) return;
    if (!this.video.muted) {
      this.mute();
      this.play();
    } else if (isNamed(error, "NotAllowedError")) this.ask(this.shown.waits);
    else this.fail();
  };

  private empty(): void {
    this.video.removeAttribute("src");
    this.video.load();
  }

  private ask(failed: boolean): void {
    this.dropFrame();
    if (this.video.currentTime === 0) this.empty();
    this.noteOnce("arriveFilmAsk");
    this.show({ ...FILM_START, asks: true, failed, seen: this.shown.seen });
  }

  private mute(): void {
    this.video.muted = true;
    this.show({ sound: false });
  }

  private readonly read = (): void => {
    this.frame = this.stage.nextFrame(this.read);
    const at = this.video.currentTime;
    if (at > 0) this.noteOnce("arriveFilmStart");
    if (this.shown.waits && at !== this.touchedAt) this.show({ waits: false });
    const moment = filmMomentAt(at);
    const seen = this.shown.seen || moment === FILM_LAST_MOMENT;
    if (seen) this.noteOnce("arriveFilmEnd");
    if (moment === null) {
      if (this.shown.lit) this.show({ lit: false });
    } else if (moment !== this.shown.moment || !this.shown.lit)
      this.show({ moment, lit: true, seen });
  };

  private readonly watch = (): void => {
    if (this.stage.page.hidden || this.shown.asks) return;
    const at = this.video.currentTime;
    this.quietSeconds = at === this.lastTime ? this.quietSeconds + 1 : 0;
    this.lastTime = at;
    if (this.quietSeconds >= FILM_PATIENCE_SECONDS) this.giveUp();
    else if (this.video.paused) {
      if (this.ready && !this.video.muted) this.mute();
      this.play();
    }
  };

  private giveUp(): void {
    if (!this.noted.has("arriveFilmTouch")) {
      this.freeze();
      return;
    }
    this.video.pause();
    this.video.muted = true;
    this.ask(true);
  }

  private readonly follow = (isShown: boolean): void => {
    if (this.shown.asks) return;
    this.quietSeconds = 0;
    if (isShown) {
      this.play();
      return;
    }
    this.dropFrame();
    this.video.pause();
  };

  private readonly fail = (): void => {
    recordCrash("film_absent");
    this.freeze();
  };

  private readonly freeze = (): void => {
    this.stop();
    this.stage.note("arriveFilmStill");
    this.stage.tell(FILM_STILL);
  };

  private show(change: Partial<FilmShown>): void {
    this.shown = { ...this.shown, ...change };
    this.stage.tell(this.shown);
  }

  private noteOnce(gesture: Gesture): void {
    if (this.noted.has(gesture)) return;
    this.noted.add(gesture);
    this.stage.note(gesture);
  }

  private dropFrame(): void {
    if (this.frame !== null) this.stage.dropFrame(this.frame);
    this.frame = null;
  }
}

export function runFilm(video: FilmVideo, stage: FilmStage): FilmControl {
  return new FilmPlayer(video, stage);
}
