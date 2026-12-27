import type { Gesture } from "@o27/data";
import { beforeEach, describe, expect, it } from "vitest";
import { FILM_FILES, FILM_LAST_MOMENT } from "./arrivalFilm";
import { takeCrashes } from "./crash";
import {
  FILM_PATIENCE_SECONDS,
  FILM_START,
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
    expect(told).toEqual([{ ...FILM_START, moment: 0, lit: true }]);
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

  it("vu jusqu'au bout au moment même où c'est compté, et pour de bon quand il recommence", () => {
    const { calm, at, notes, shown } = theatre();
    calm();
    for (const second of [7, 20, 58]) {
      at(second);
      expect(shown()?.seen).toBe(false);
    }
    at(60);
    expect([shown()?.seen, notes.at(-1)]).toEqual([true, "arriveFilmEnd"]);
    for (const second of [63.2, 1, 7, 20]) {
      at(second);
      expect(shown()?.seen).toBe(true);
    }
  });

  it("le dernier texte est bien le dernier du film", () => {
    const { calm, at, shown } = theatre();
    calm();
    at(62);
    expect(shown()?.moment).toBe(FILM_LAST_MOMENT);
  });
});

const isStill = (stage: ReturnType<typeof theatre>): void => {
  expect(stage.shown()).toEqual(FILM_STILL);
  expect(stage.notes.filter((gesture) => gesture === "arriveFilmStill")).toHaveLength(1);
  expect(stage.video.src).toBe("");
  expect(stage.video.paused).toBe(true);
  expect(stage.waiting()).toBe(0);
  expect(stage.video.listeners.size + stage.page.listeners.size).toBe(0);
};

describe("tout échec mène à la page sans film", () => {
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

describe("le navigateur attend un toucher (iPhone en économie d'énergie)", () => {
  async function asking() {
    const phone = { touched: false };
    const stage = theatre(() => (phone.touched ? null : "NotAllowedError"));
    stage.calm();
    await settle();
    const touch = (): void => {
      phone.touched = true;
      stage.control.start();
      phone.touched = false;
    };
    return { ...stage, phone, touch };
  }
  const waiting = { ...FILM_START, waits: true };
  const asks = (
    stage: Pick<ReturnType<typeof theatre>, "shown" | "video" | "frames">,
    { source = "", failed = false }: { source?: string; failed?: boolean } = {},
  ): void => {
    expect(stage.shown()).toEqual({ ...FILM_START, asks: true, failed });
    expect([stage.video.src, stage.video.paused]).toEqual([source, true]);
    expect([stage.video.muted, stage.frames.size]).toEqual([true, 0]);
  };

  it("le film refusé, même muet, demande un toucher : il n'est ni abandonné ni une panne", async () => {
    const stage = await asking();
    asks(stage);
    expect(stage.notes).toEqual(["arriveFilmAsk"]);
    expect(takeCrashes()).toEqual([]);
  });

  it("il attend sans fin : ni nouvel essai chaque seconde, ni abandon", async () => {
    const stage = await asking();
    stage.seconds(FILM_PATIENCE_SECONDS * 10);
    await settle();
    expect(stage.video.plays).toBe(1);
    asks(stage);
  });

  it("le film refusé avant d'avoir commencé rend sa source, et le toucher la repose dans le geste", async () => {
    const stage = await asking();
    expect([stage.video.src, stage.video.loads]).toEqual(["", 1]);
    const atPlay: unknown[] = [];
    const before = stage.told.length;
    stage.video.refuse = () => {
      atPlay.push(stage.video.src, stage.told.length);
      return null;
    };
    stage.control.start();
    expect(atPlay).toEqual([FILM_FILES.film, before]);
  });

  it("le toucher lance le film dans le geste même, avant de rien dire à l'écran", async () => {
    const stage = await asking();
    const before = stage.told.length;
    const saidAtPlay: number[] = [];
    stage.video.refuse = () => {
      saidAtPlay.push(stage.told.length);
      return null;
    };
    stage.control.start();
    expect(saidAtPlay).toEqual([before]);
    expect([stage.video.paused, stage.video.muted]).toEqual([false, true]);
    expect(stage.shown()).toEqual(waiting);
    await settle();
    stage.at(7);
    expect(stage.shown()).toMatchObject({ asks: false, moment: 0, lit: true });
    expect(stage.notes).toEqual(["arriveFilmAsk", "arriveFilmTouch", "arriveFilmStart"]);
  });

  it("le toucher refusé lui aussi : le bouton revient, un essai par toucher, compté une fois", async () => {
    const stage = await asking();
    for (const plays of [2, 3]) {
      stage.control.start();
      await settle();
      stage.seconds(FILM_PATIENCE_SECONDS * 2);
      asks(stage, { failed: true });
      expect(stage.video.plays).toBe(plays);
    }
    expect(stage.notes).toEqual(["arriveFilmAsk", "arriveFilmTouch"]);
  });

  it.each([
    [0, ""],
    [20, FILM_FILES.film],
  ] as const)(
    "touché, le film qui ne vient pas en huit secondes rend le bouton, son coupé (arrêté à %i s)",
    async (stopped, source) => {
      const stage = await asking();
      stage.seconds(FILM_PATIENCE_SECONDS - 1);
      stage.touch();
      stage.at(stopped);
      if (stopped > 0) stage.seconds(1);
      stage.control.toggleSound();
      stage.seconds(FILM_PATIENCE_SECONDS - 1);
      expect(stage.shown()).toMatchObject({ asks: false, still: false, sound: true });
      stage.seconds(1);
      asks(stage, { source, failed: true });
      expect([stage.video.currentTime, stage.video.plays]).toEqual([stopped, 2]);
      expect(takeCrashes()).toEqual([]);
      stage.touch();
      expect([stage.video.src, stage.video.plays]).toEqual([FILM_FILES.film, 3]);
      expect(stage.shown()).toEqual(waiting);
    },
  );

  it.each([0, 20])(
    "touché, il attend jusqu'à la première image (reparti de %i s) ; rendu, il dit l'échec",
    async (from) => {
      const stage = await asking();
      stage.video.currentTime = from;
      expect(stage.shown()).toMatchObject({ waits: false, failed: false });
      stage.touch();
      stage.at(from);
      expect(stage.shown()).toMatchObject({ waits: true, failed: false });
      stage.at(from + 0.1);
      expect(stage.shown()).toMatchObject({ waits: false, failed: false });
      stage.seconds(FILM_PATIENCE_SECONDS + 1);
      expect(stage.shown()).toMatchObject({ asks: true, waits: false, failed: true });
      stage.touch();
      expect(stage.shown()).toMatchObject({ waits: true, failed: false });
    },
  );

  it("arrêté par le téléphone après avoir avancé, puis refusé : il attend un toucher, sans échec", async () => {
    const stage = await asking();
    stage.touch();
    stage.at(7);
    stage.video.pause();
    stage.seconds(1);
    await settle();
    expect(stage.shown()).toMatchObject({ asks: true, waits: false, failed: false });
  });

  it("la patience déjà entamée avant le refus ne compte pas après le toucher", async () => {
    const stage = theatre();
    stage.calm();
    stage.seconds(FILM_PATIENCE_SECONDS - 2);
    stage.video.pause();
    stage.video.refuse = () => "NotAllowedError";
    stage.seconds(1);
    await settle();
    asks(stage);
    stage.video.refuse = null;
    stage.control.start();
    stage.seconds(FILM_PATIENCE_SECONDS - 1);
    expect(stage.shown()?.still).toBe(false);
  });

  it("page quittée puis retrouvée : lancé, la reprise refusée rend le bouton, là où il en était", async () => {
    const stage = await asking();
    stage.touch();
    stage.at(20);
    stage.page.turn(true);
    stage.page.turn(false);
    await settle();
    asks(stage, { source: FILM_FILES.film });
    expect(stage.video.currentTime).toBe(20);
    stage.touch();
    stage.at(20.1);
    expect(stage.shown()).toMatchObject({ asks: false, moment: 2, lit: true });
  });

  it("déjà vu jusqu'au bout, puis refusé au retour sur la page : il reste vu", async () => {
    const stage = await asking();
    stage.touch();
    stage.at(60);
    stage.at(7);
    stage.page.turn(true);
    stage.page.turn(false);
    await settle();
    expect(stage.shown()).toEqual({ ...FILM_START, asks: true, seen: true });
    stage.touch();
    expect(stage.shown()).toEqual({ ...waiting, seen: true });
  });

  it("page quittée puis retrouvée sur le bouton : il est encore là, sans nouvel essai", async () => {
    const stage = await asking();
    stage.page.turn(true);
    stage.page.turn(false);
    await settle();
    expect(stage.video.plays).toBe(1);
    asks(stage);
  });

  it("mis en pause par le téléphone, son mis : la reprise refusée rend le bouton, son coupé", async () => {
    const stage = await asking();
    stage.touch();
    stage.at(3);
    stage.control.toggleSound();
    stage.video.pause();
    stage.seconds(1);
    await settle();
    asks(stage, { source: FILM_FILES.film });
  });

  it("son mis puis coupé, puis la pause du téléphone : le bouton revient aussi", async () => {
    const stage = await asking();
    stage.touch();
    stage.at(3);
    stage.control.toggleSound();
    stage.control.toggleSound();
    stage.video.pause();
    stage.seconds(1);
    await settle();
    asks(stage, { source: FILM_FILES.film });
  });

  it("le son touché avant le départ : refusé avec puis sans le son, le film demande un toucher", async () => {
    const stage = theatre(() => "NotAllowedError");
    stage.control.toggleSound();
    stage.calm();
    await settle();
    asks(stage);
  });

  it("le fichier absent se découvre au toucher : plus de bouton, la page sans film", async () => {
    const stage = await asking();
    stage.video.refuse = () => "NotSupportedError";
    stage.touch();
    await settle();
    isStill(stage);
    expect(takeCrashes()).toEqual(["film_absent"]);
  });

  it("« réduire les animations » pendant l'attente : plus de bouton, la page sans film", async () => {
    const stage = await asking();
    stage.lessMotion();
    isStill(stage);
  });

  it("« C'est parti » touché pendant l'attente rend la vidéo ; un toucher de plus ne fait rien", async () => {
    const stage = await asking();
    stage.control.stop();
    stage.touch();
    await settle();
    expect([stage.video.src, stage.video.plays]).toEqual(["", 1]);
    expect(stage.waiting() + stage.video.listeners.size + stage.page.listeners.size).toBe(0);
    expect(stage.notes).toEqual(["arriveFilmAsk"]);
  });

  it("chez qui le film part seul, rien ne se demande, et le toucher ne relance rien", () => {
    const stage = theatre();
    stage.calm();
    stage.at(3);
    stage.control.start();
    expect([stage.told, stage.video.plays]).toEqual([[], 1]);
    expect(stage.notes).toEqual(["arriveFilmStart"]);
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
