import type { Gesture } from "@o27/data";
import { beforeEach, describe, expect, it } from "vitest";
import { FILM_FILES, FILM_LAST_MOMENT } from "./arrivalFilm";
import { takeCrashes } from "./crash";
import {
  FILM_PATIENCE_SECONDS,
  FILM_STILL,
  mayPlayFilm,
  runFilm,
  stillPicture,
} from "./filmPlayer";
import type { FilmShown, FilmVideo } from "./filmPlayer";

type Refusal = "NotAllowedError" | "NotSupportedError" | "AbortError";

const refusal = (name: Refusal): Error => Object.assign(new Error(name), { name });

class FakeVideo implements FilmVideo {
  readonly asked: string[] = [];
  private from = "";
  get src(): string {
    return this.from;
  }
  set src(next: string) {
    this.asked.push(next);
    this.from = next;
  }
  muted = false;
  paused = true;
  currentTime = 0;
  plays = 0;
  loads = 0;
  refuse: (() => Refusal | null) | null = null;
  readonly listeners = new Set<() => void>();
  readonly play = (): Promise<void> => {
    this.plays += 1;
    const name = this.refuse?.() ?? null;
    if (name !== null) return Promise.reject(refusal(name));
    this.paused = false;
    return Promise.resolve();
  };
  readonly pause = (): void => {
    this.paused = true;
  };
  readonly load = (): void => {
    this.loads += 1;
  };
  readonly removeAttribute = (): void => {
    this.from = "";
  };
  readonly addEventListener = (_: "error", listener: () => void): void => {
    this.listeners.add(listener);
  };
  readonly removeEventListener = (_: "error", listener: () => void): void => {
    this.listeners.delete(listener);
  };
}

class FakePage {
  hidden = false;
  readonly listeners = new Set<() => void>();
  readonly addEventListener = (_: "visibilitychange", listener: () => void): void => {
    this.listeners.add(listener);
  };
  readonly removeEventListener = (_: "visibilitychange", listener: () => void): void => {
    this.listeners.delete(listener);
  };
  turn(hidden: boolean): void {
    this.hidden = hidden;
    for (const listener of this.listeners) listener();
  }
}

function theatre(refuse: FakeVideo["refuse"] = null) {
  const video = new FakeVideo();
  video.refuse = refuse;
  const page = new FakePage();
  const waits = { calm: new Set<() => void>(), second: new Set<() => void>() };
  const still = new Set<() => void>();
  const frames = new Map<number, () => void>();
  const notes: Gesture[] = [];
  const told: FilmShown[] = [];
  let id = 0;
  const wait = (set: Set<() => void>) => (run: () => void) => {
    set.add(run);
    return () => {
      set.delete(run);
    };
  };
  const control = runFilm(video, {
    page,
    whenCalm: wait(waits.calm),
    everySecond: wait(waits.second),
    onLessMotion: wait(still),
    nextFrame(run) {
      id += 1;
      frames.set(id, run);
      return id;
    },
    dropFrame: (dropped) => {
      frames.delete(dropped);
    },
    note: (gesture) => notes.push(gesture),
    tell: (shown) => told.push(shown),
  });
  const all = (set: Set<() => void>): void => {
    for (const run of [...set]) run();
  };
  return {
    video,
    page,
    notes,
    told,
    control,
    frames,
    waiting: () => waits.calm.size + waits.second.size + still.size + frames.size,
    calm: () => {
      all(waits.calm);
    },
    lessMotion: () => {
      all(still);
    },
    at: (seconds: number) => {
      video.currentTime = seconds;
      const due = [...frames.values()];
      frames.clear();
      for (const run of due) run();
    },
    seconds: (count: number) => {
      for (let second = 0; second < count; second += 1) all(waits.second);
    },
    shown: () => told.at(-1),
  };
}

const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

beforeEach(() => {
  takeCrashes();
});

describe("le film ne se demande qu'à qui le verra", () => {
  it("ni avec les données économisées, ni en 2g ou 3g, ni avec moins d'animations", () => {
    expect(mayPlayFilm({ saveData: true, effectiveType: "4g" }, false)).toBe(false);
    for (const effectiveType of ["slow-2g", "2g", "3g"])
      expect(mayPlayFilm({ effectiveType }, false)).toBe(false);
    expect(mayPlayFilm({ effectiveType: "4g" }, true)).toBe(false);
  });

  it("un bon réseau, ou un navigateur qui n'en dit rien (Safari), a le film", () => {
    expect(mayPlayFilm({ effectiveType: "4g", saveData: false }, false)).toBe(true);
    expect(mayPlayFilm(undefined, false)).toBe(true);
    expect(mayPlayFilm({}, false)).toBe(true);
  });

  it("réseau faible ou film tenté : l'image d'attente ; sinon l'image fixe", () => {
    expect(stillPicture(false, { saveData: true })).toBe(FILM_FILES.wait);
    for (const effectiveType of ["slow-2g", "2g", "3g"])
      expect(stillPicture(false, { effectiveType })).toBe(FILM_FILES.wait);
    expect(stillPicture(true, { effectiveType: "4g" })).toBe(FILM_FILES.wait);
    expect(stillPicture(false, { effectiveType: "4g" })).toBe(FILM_FILES.still);
    expect(stillPicture(false, undefined)).toBe(FILM_FILES.still);
  });

  it("rien n'est téléchargé avant que la page soit au repos, puis il part muet", () => {
    const { video, calm } = theatre();
    expect([video.src, video.plays]).toEqual(["", 0]);
    calm();
    expect(video.src).toBe(FILM_FILES.film);
    expect([video.muted, video.plays]).toEqual([true, 1]);
  });
});

describe("les textes suivent le film", () => {
  it("un texte s'allume à son instant et s'éteint au sien ; rien n'est redit entre deux images", () => {
    const { calm, at, told } = theatre();
    calm();
    at(1);
    expect(told).toEqual([]);
    at(7);
    at(7.1);
    expect(told).toEqual([{ still: false, moment: 0, lit: true, sound: false }]);
    at(12);
    at(12.1);
    expect(told).toHaveLength(2);
    expect(told.at(-1)).toMatchObject({ moment: 0, lit: false });
    at(12.3);
    expect(told.at(-1)).toMatchObject({ moment: 1, lit: true });
  });

  it("commencé et vu jusqu'au bout : une fois chacun, même quand il recommence", () => {
    const { calm, at, notes } = theatre();
    calm();
    at(0);
    expect(notes).toEqual([]);
    for (let turn = 0; turn < 2; turn += 1) for (const second of [0.1, 40, 62]) at(second);
    expect(notes).toEqual(["arriveFilmStart", "arriveFilmEnd"]);
  });

  it("le dernier texte est bien le dernier du film", () => {
    const { calm, at, shown } = theatre();
    calm();
    at(62);
    expect(shown()?.moment).toBe(FILM_LAST_MOMENT);
  });
});

describe("tout échec mène à la page sans film", () => {
  const isStill = (stage: ReturnType<typeof theatre>): void => {
    expect(stage.shown()).toEqual(FILM_STILL);
    expect(stage.notes.filter((gesture) => gesture === "arriveFilmStill")).toHaveLength(1);
    expect(stage.video.src).toBe("");
    expect(stage.video.paused).toBe(true);
    expect(stage.waiting()).toBe(0);
    expect(stage.video.listeners.size + stage.page.listeners.size).toBe(0);
  };

  it.each([true, false])(
    "le fichier ne vient pas (événement d'erreur : %s) : l'erreur est notée, une seule fois",
    async (told) => {
      const stage = theatre(() => "NotSupportedError");
      stage.calm();
      if (told) for (const listener of [...stage.video.listeners]) listener();
      await settle();
      isStill(stage);
      expect(takeCrashes()).toEqual(["film_absent"]);
    },
  );

  it("le navigateur refuse la lecture, même muette (iPhone en économie d'énergie)", async () => {
    const stage = theatre(() => "NotAllowedError");
    stage.calm();
    await settle();
    isStill(stage);
    expect(takeCrashes()).toEqual([]);
  });

  it("le film ne part jamais : au bout de quelques secondes, plus d'attente", () => {
    const stage = theatre();
    stage.calm();
    stage.seconds(FILM_PATIENCE_SECONDS - 1);
    expect(stage.told).toEqual([]);
    stage.seconds(1);
    isStill(stage);
  });

  it("la page lente à charger ne prend rien sur la patience du film", () => {
    const stage = theatre();
    stage.seconds(FILM_PATIENCE_SECONDS - 1);
    stage.calm();
    stage.seconds(FILM_PATIENCE_SECONDS - 1);
    expect(stage.told).toEqual([]);
    stage.seconds(1);
    isStill(stage);
  });

  it("la page ne finit jamais de charger : la page sans film paraît, le film n'est pas demandé", () => {
    const stage = theatre();
    stage.seconds(FILM_PATIENCE_SECONDS);
    isStill(stage);
    expect([stage.video.asked, stage.video.plays]).toEqual([[], 0]);
  });

  it("le réseau se coupe en route : l'image figée ne dure pas", () => {
    const stage = theatre();
    stage.calm();
    for (let second = 1; second < 20; second += 1) {
      stage.at(second);
      stage.seconds(1);
    }
    expect(stage.shown()?.still).toBe(false);
    stage.seconds(FILM_PATIENCE_SECONDS);
    isStill(stage);
  });

  it("« réduire les animations » mis en route coupe le film", () => {
    const stage = theatre();
    stage.calm();
    stage.at(3);
    stage.lessMotion();
    isStill(stage);
  });

  it("une lecture interrompue n'est pas un refus", async () => {
    const stage = theatre(() => "AbortError");
    stage.calm();
    await settle();
    expect(stage.told).toEqual([]);
    stage.video.refuse = null;
    stage.seconds(1);
    expect(stage.video.paused).toBe(false);
  });
});

describe("le son du film", () => {
  it("muet au départ, un toucher le met, un autre le coupe ; mis, il compte une fois", () => {
    const { video, calm, control, notes, shown } = theatre();
    calm();
    control.toggleSound();
    expect([video.muted, shown()?.sound]).toEqual([false, true]);
    control.toggleSound();
    expect([video.muted, shown()?.sound]).toEqual([true, false]);
    control.toggleSound();
    expect(notes).toEqual(["arriveFilmSound"]);
  });

  it("touché avant que le film soit là, il ne le demande pas plus tôt et vaut à son départ", () => {
    const { video, calm, control } = theatre();
    control.toggleSound();
    expect([video.src, video.plays]).toEqual(["", 0]);
    calm();
    expect([video.muted, video.plays]).toEqual([false, 1]);
  });

  it("touché avant que le film soit demandé, il reste mis pendant l'attente", () => {
    const { video, calm, control, seconds, shown } = theatre();
    control.toggleSound();
    seconds(1);
    calm();
    expect([video.muted, shown()?.sound, video.paused]).toEqual([false, true, false]);
  });

  it("mis en pause du dehors, son mis : le film reprend muet, et le bouton le dit", () => {
    const { video, calm, control, seconds, shown } = theatre();
    calm();
    control.toggleSound();
    video.pause();
    seconds(1);
    expect([video.paused, video.muted, shown()?.sound]).toEqual([false, true, false]);
    control.toggleSound();
    expect([video.muted, shown()?.sound]).toEqual([false, true]);
  });

  it("le navigateur refuse le son au retour : le film reprend muet, et le bouton le dit", async () => {
    const { video, page, calm, control, shown } = theatre();
    calm();
    control.toggleSound();
    page.turn(true);
    video.refuse = () => (video.muted ? null : "NotAllowedError");
    page.turn(false);
    await settle();
    expect([video.paused, video.muted, shown()?.sound, shown()?.still]).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });
});

describe("la page cachée, la page quittée (F-16)", () => {
  it("cachée, le film s'arrête et la patience aussi ; revenue, il reprend", () => {
    const { video, page, calm, seconds, frames, told } = theatre();
    calm();
    page.turn(true);
    expect([video.paused, frames.size]).toEqual([true, 0]);
    seconds(FILM_PATIENCE_SECONDS * 3);
    expect(told).toEqual([]);
    page.turn(false);
    expect([video.paused, frames.size]).toEqual([false, 1]);
  });

  it("ouverte cachée, elle ne lit le film qu'une fois montrée", () => {
    const { video, page, calm } = theatre();
    page.turn(true);
    calm();
    expect([video.src, video.plays]).toEqual(["", 0]);
    page.turn(false);
    expect([video.src, video.plays]).toEqual([FILM_FILES.film, 1]);
  });

  it("quittée, la vidéo est rendue, plus rien n'écoute, et rien n'est compté", async () => {
    const stage = theatre();
    stage.calm();
    stage.control.stop();
    stage.control.stop();
    stage.control.toggleSound();
    await settle();
    expect([stage.video.src, stage.video.loads, stage.video.paused]).toEqual(["", 1, true]);
    expect(stage.waiting() + stage.video.listeners.size + stage.page.listeners.size).toBe(0);
    expect([stage.told, stage.notes]).toEqual([[], []]);
  });

  it("quittée avant même que le film soit demandé, il ne l'est jamais", () => {
    const { video, control, calm } = theatre();
    control.stop();
    calm();
    expect(video.src).toBe("");
  });
});
