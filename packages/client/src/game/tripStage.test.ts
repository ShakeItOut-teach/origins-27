import { describe, expect, it } from "vitest";
import type { Moment, RoadShift } from "./tripPose";
import type { SwimScene } from "./tripScene";
import { GameClock, SwimStage } from "./tripStage";
import type { SwimMoment, SwimPlace } from "./tripStage";
import { army, dropLay, oceanLay, PHONE, swimTo, tripTo } from "./tripSwim.fixture";

const LAY = dropLay(4, PHONE);
const SCENE: SwimScene = { room: null, trips: [swimTo(LAY, tripTo("h:-5:1"))] };
const EMPTY: SwimScene = { room: null, trips: [] };
const PLACE: SwimPlace = { home: { x: 180, y: 300 }, cell: 1, frame: PHONE };

interface Shown {
  readonly scene: SwimScene;
  readonly moment: Moment;
  readonly home: SwimPlace["home"];
  readonly ways: readonly RoadShift[];
}

function stand() {
  const asked = new Map<number, (at: number) => void>();
  const drawn: Shown[] = [];
  let last = 0;
  const frames = {
    ask: (step: (at: number) => void): number => {
      last += 1;
      asked.set(last, step);
      return last;
    },
    drop: (id: number): void => {
      asked.delete(id);
    },
  };
  const stage = new SwimStage(
    frames,
    (scene, ways, { moment, home }) => {
      drawn.push({ scene, home, moment: { ...moment }, ways: ways.map((way) => ({ ...way })) });
    },
    900,
  );
  const play = (at: number): number => {
    const steps = [...asked.values()];
    asked.clear();
    for (const step of steps) step(at);
    return steps.length;
  };
  const show = (more: Partial<SwimMoment> = {}): void => {
    stage.show({ scene: SCENE, now: 20_000, place: PLACE, isShown: true, isStill: false, ...more });
  };
  return { stage, drawn, asked, play, show };
}

describe("la boucle de dessin s'arrête", () => {
  it("ouverte, avec un trajet : une image à la fois, une seule demande en attente", () => {
    const { drawn, asked, play, show } = stand();
    show();
    show({ now: 20_250 });
    expect(asked.size).toBe(1);
    expect(play(16)).toBe(1);
    expect(play(32)).toBe(1);
    expect(drawn).toHaveLength(2);
    expect(asked.size).toBe(1);
  });

  it.each([
    ["la carte fermée ou cachée", { isShown: false }],
    ["sans trajet", { scene: EMPTY }],
    ["« réduire les animations »", { isStill: true }],
  ] as const)("%s : plus aucune image demandée", (_, more) => {
    const { stage, drawn, asked, play, show } = stand();
    show(more);
    expect(asked.size).toBe(0);
    show();
    play(16);
    expect(stage.isRunning).toBe(true);
    show(more);
    const before = drawn.length;
    expect(asked.size).toBe(0);
    expect(stage.isRunning).toBe(false);
    expect(play(32)).toBe(0);
    expect(drawn).toHaveLength(before);
    show();
    expect(asked.size).toBe(1);
  });

  it("démontée : la dernière demande est rendue", () => {
    const { stage, asked, show } = stand();
    show();
    stage.stop();
    expect(asked.size).toBe(0);
  });

  it("cachée, elle ne dessine pas non plus quand la carte glisse ou que l'heure passe", () => {
    const { stage, drawn, show } = stand();
    for (const isStill of [true, false]) {
      show({ isShown: false, isStill });
      show({ isShown: false, isStill, now: 60_000 });
      stage.glide({ ...PLACE, cell: 2 });
    }
    expect(drawn).toHaveLength(0);
  });
});

describe("« réduire les animations » : un dessin, refait seulement s'il change", () => {
  it("rien tant que le groupe n'a pas avancé d'un pas visible", () => {
    const { drawn, show } = stand();
    show({ isStill: true });
    for (let now = 20_000; now < 20_500; now += 250) show({ isStill: true, now });
    expect(drawn).toHaveLength(1);
    show({ isStill: true, now: 40_000 });
    expect(drawn).toHaveLength(2);
    expect(drawn[1]?.moment).toMatchObject({ now: 40_000, isStill: true });
  });

  it("le combat, le retour et la carte qu'on fait glisser se redessinent", () => {
    const { stage, drawn, show } = stand();
    for (const now of [59_900, 60_100, 70_100, 129_000, 130_000]) show({ isStill: true, now });
    expect(drawn).toHaveLength(5);
    stage.glide({ ...PLACE, home: { x: 10, y: 10 } });
    expect(drawn.at(-1)?.home).toEqual({ x: 10, y: 10 });
  });
});

describe("la carte qui glisse", () => {
  it("les cellules suivent la carte dans la même image, sans demande de plus", () => {
    const { stage, drawn, asked, play, show } = stand();
    show();
    play(16);
    const home = { x: 200, y: 310 };
    stage.glide({ ...PLACE, home });
    expect(drawn.at(-1)?.home).toEqual(home);
    expect(drawn.at(-1)?.moment.at).toBe(16);
    expect(asked.size).toBe(1);
    play(32);
    expect(drawn.at(-1)?.home).toEqual(home);
  });

  it("une route recalculée se rejoint en douceur, sans saut", () => {
    const { drawn, play, show } = stand();
    show();
    play(100);
    expect(drawn.at(-1)?.ways[0]).toMatchObject({ before: null, part: 1 });
    const lay = oceanLay(4, PHONE);
    const other = { ...SCENE, trips: [swimTo(lay, tripTo("h:-5:1", { party: army(2400) }))] };
    show({ scene: other });
    play(200);
    expect(drawn.at(-1)?.ways[0]?.before).not.toBeNull();
    play(550);
    expect(drawn.at(-1)?.ways[0]?.part).toBeCloseTo(0.5);
    play(1100);
    expect(drawn.at(-1)?.ways[0]).toMatchObject({ before: null, part: 1 });
  });
});

describe("l'heure des cellules", () => {
  it("avance à chaque image entre deux battements de l'horloge du jeu", () => {
    const clock = new GameClock();
    clock.tell(5000);
    expect(clock.read(100)).toBe(5000);
    clock.tell(5000);
    expect(clock.read(116)).toBe(5016);
    clock.tell(5250);
    expect(clock.read(350)).toBeCloseTo(5250);
  });

  it("un battement en retard ne la fait pas trembler, un vrai saut la recale", () => {
    const clock = new GameClock();
    clock.tell(5000);
    clock.read(100);
    clock.tell(5250);
    expect(Math.abs(clock.read(370) - 5270)).toBeLessThan(3);
    clock.tell(90_000);
    expect(clock.read(400)).toBe(90_000);
  });

  it("un petit écart se rattrape en quelques secondes", () => {
    const clock = new GameClock();
    clock.tell(5000);
    clock.read(0);
    let gap = 0;
    for (let tick = 1; tick <= 40; tick += 1) {
      clock.tell(5500 + tick * 250);
      gap = clock.read(tick * 250) - (5500 + tick * 250);
    }
    expect(Math.abs(gap)).toBeLessThan(10);
  });
});
