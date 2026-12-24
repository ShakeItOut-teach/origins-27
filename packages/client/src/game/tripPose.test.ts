import { partyOf } from "@o27/core";
import { describe, expect, it } from "vitest";
import { TripPoser } from "./tripPose";
import type { Pose } from "./tripPose";
import {
  army,
  BEATS,
  dropLay,
  momentAt,
  PHONE,
  swimTo,
  TALL,
  TIMES,
  tripTo,
} from "./tripSwim.fixture";
import type { CutTrip } from "./cutTrips";
import type { SwimTrip } from "./tripScene";

const LAY = dropLay(4, TALL);
const TARGET = "h:-5:1";
const HOME_HALF = 46;
const OUT_MS = TIMES.arrivesAt;

const tripOf = (more: Partial<CutTrip> = {}): SwimTrip => swimTo(LAY, tripTo(TARGET, more));

function posesAt(trip: SwimTrip, now: number, more: Parameters<typeof momentAt>[1] = {}): Pose[] {
  const poser = new TripPoser(BEATS);
  const scene = { room: LAY.ground.room, trips: [trip] };
  poser.pose(
    scene,
    trip,
    { road: trip.road, before: null, part: 1, links: [], isFresh: false },
    momentAt(now, more),
  );
  return poser.poses.slice(0, poser.count).map((pose) => ({ ...pose }));
}

const far = ({ x, y }: Pose): number => Math.hypot(x, y);
const outOf = (poses: readonly Pose[]): number =>
  poses.filter((pose) => far(pose) > HOME_HALF).length;
const middle = (poses: readonly Pose[]): { x: number; y: number } => ({
  x: poses.reduce((sum, { x }) => sum + x, 0) / poses.length,
  y: poses.reduce((sum, { y }) => sum + y, 0) / poses.length,
});

describe("la place des cellules", () => {
  it("ne dépend que de l'heure : la même heure donne la même image, dans n'importe quel ordre", () => {
    const trip = tripOf();
    const poser = new TripPoser(BEATS);
    const scene = { room: LAY.ground.room, trips: [trip] };
    const way = { road: trip.road, before: null, part: 1, links: [], isFresh: false };
    const seen = (now: number): Pose[] => {
      poser.pose(scene, trip, way, momentAt(now));
      return poser.poses.slice(0, poser.count).map((pose) => ({ ...pose }));
    };
    const first = seen(20_000);
    for (const now of [90_000, 65_000, 1000]) seen(now);
    expect(seen(20_000)).toEqual(first);
    expect(posesAt(trip, 20_000)).toEqual(first);
  });

  it("elles sortent de la cellule du joueur une à une", () => {
    const trip = tripOf();
    expect(outOf(posesAt(trip, 0))).toBe(0);
    const counts = Array.from({ length: 19 }, (_, step) => outOf(posesAt(trip, step * 50)));
    expect(new Set(counts).size).toBeGreaterThanOrEqual(4);
    expect(outOf(posesAt(trip, 3000))).toBe(5);
  });

  it("au milieu de l'aller, le groupe est à la moitié de sa route, tête vers la proie", () => {
    const trip = tripOf();
    const poses = posesAt(trip, OUT_MS / 2);
    const at = middle(poses);
    const to = trip.road.to;
    expect(Math.hypot(at.x, at.y)).toBeGreaterThan(HOME_HALF);
    expect(Math.hypot(to.x - at.x, to.y - at.y)).toBeLessThan(Math.hypot(to.x, to.y));
    const later = middle(posesAt(trip, OUT_MS / 2 + 4000));
    const gone = { x: later.x - at.x, y: later.y - at.y };
    for (const { turn } of poses) {
      expect(Math.cos(turn) * gone.x + Math.sin(turn) * gone.y).toBeGreaterThan(0);
    }
  });

  it("au combat, elles entourent la proie et lui font face", () => {
    const trip = tripOf({ party: army(2400) });
    const poses = posesAt(trip, 65_000);
    expect(poses).toHaveLength(12);
    const angles = poses.map(({ x, y, turn }) => {
      const [dx, dy] = [trip.road.to.x - x, trip.road.to.y - y];
      expect(Math.hypot(dx, dy)).toBeGreaterThan(24);
      expect(Math.hypot(dx, dy)).toBeLessThan(115);
      expect(Math.cos(turn) * dx + Math.sin(turn) * dy).toBeGreaterThan(0);
      return Math.atan2(dy, dx);
    });
    expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(Math.PI / 2);
  });

  it("au combat, une cellule au-dessus ou au-dessous de la proie ne se retourne pas", () => {
    for (const [x, y] of [
      [0, -45],
      [3, 45],
      [-4, 45],
      [2.6e-15, 45],
    ] as const) {
      const base = tripOf({ party: partyOf({ swift: 1 }) });
      const trip = {
        ...base,
        road: { ...base.road, to: { x: 0, y: -260 } },
        seats: [{ x, y, side: 0, far: 45 }],
      };
      const sides = new Set<boolean>();
      for (let now = 62_000; now < 66_000; now += 16) {
        for (const { isFlipped } of posesAt(trip, now)) sides.add(isFlipped);
      }
      expect(sides.size, `${String(x)}, ${String(y)}`).toBe(1);
    }
  });

  it("au retour, les survivantes rentrent chargées, tête vers la cellule, les autres s'effacent", () => {
    const left = partyOf({ hunter: 15, armored: 0, swift: 15 });
    const trip = tripOf({ left, load: "proteins" });
    const turning = posesAt(trip, TIMES.leavesAt + 300);
    expect(turning).toHaveLength(5);
    expect(turning.filter(({ alpha }) => alpha < 1).every(({ who }) => who === "armored")).toBe(
      true,
    );
    const poses = posesAt(trip, 100_000);
    expect(poses.length).toBeLessThan(5);
    expect(poses.every(({ load, who }) => load === "proteins" && who !== "armored")).toBe(true);
    for (const { x, y, turn } of poses) {
      expect(Math.cos(turn) * -x + Math.sin(turn) * -y).toBeGreaterThan(0);
    }
    expect(outOf(posesAt(trip, TIMES.returnsAt - 1))).toBe(0);
    expect(posesAt(trip, TIMES.returnsAt)).toEqual([]);
  });

  it("une défaite ou une sortie rappelée rentre à vide", () => {
    expect(posesAt(tripOf(), 100_000).every(({ load }) => load === null)).toBe(true);
  });

  it("rappelée sur le retour, la bulle continue, sans refaire de demi-tour ni sauter", () => {
    const harvest = { party: null, load: "sugar" as const };
    const planned = 2 * OUT_MS;
    const times = { ...TIMES, leavesAt: OUT_MS, returnsAt: planned };
    const going = tripOf({ ...harvest, times });
    const now = 100_000;
    const back = {
      ...times,
      cancelled: true,
      returnsAt: now + (planned - now) / 10,
      recalledAt: now,
    };
    const trip = tripOf({ ...harvest, load: null, times: back });
    const [was] = posesAt(going, now);
    const [is] = posesAt(trip, now);
    const [next] = posesAt(trip, now + 16);
    if (was === undefined || is === undefined || next === undefined) throw new Error("bulle");
    expect(Math.hypot(is.x - was.x, is.y - was.y)).toBeLessThan(2);
    expect(Math.cos(is.turn - was.turn)).toBeGreaterThan(0.97);
    expect(Math.cos(next.turn - was.turn)).toBeGreaterThan(0.97);
  });

  it("rappelées, elles font demi-tour là où elles étaient, sans saut", () => {
    const recalled = 30_000;
    const returnsAt = recalled + recalled / 10;
    const times = { ...TIMES, cancelled: true, returnsAt, recalledAt: recalled };
    const trip = tripOf({ times });
    const before = middle(posesAt(tripOf(), recalled));
    const after = middle(posesAt(trip, recalled));
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(1);
    expect(outOf(posesAt(trip, times.returnsAt - 1))).toBe(0);
  });

  it("jamais de saut d'une image à l'autre, du départ au retour", () => {
    const trip = tripOf({ load: "proteins" });
    let was = posesAt(trip, 0);
    for (let now = 16; now < TIMES.returnsAt; now += 16) {
      const poses = posesAt(trip, now);
      expect(poses).toHaveLength(was.length);
      for (const [index, { x, y }] of poses.entries()) {
        const old = was[index];
        if (old === undefined) throw new Error("cellule attendue");
        expect(Math.hypot(x - old.x, y - old.y), String(now)).toBeLessThan(6);
      }
      was = poses;
    }
  }, 20_000);

  it("la grande armée reste dans la goutte, à une marge du bord", () => {
    for (const id of dropLay(4, PHONE).ids) {
      const lay = dropLay(4, PHONE);
      const trip = swimTo(lay, tripTo(id, { party: army(2400) }));
      const poser = new TripPoser(BEATS);
      const scene = { room: lay.ground.room, trips: [trip] };
      const way = { road: trip.road, before: null, part: 1, links: [], isFresh: false };
      for (let now = 0; now < TIMES.returnsAt; now += 1700) {
        poser.pose(scene, trip, way, momentAt(now));
        for (const { x, y } of poser.poses.slice(0, poser.count)) {
          expect(Math.abs(x)).toBeLessThanOrEqual(PHONE.width / 2 - 24);
          expect(Math.abs(y)).toBeLessThanOrEqual(PHONE.height / 2 - 24);
        }
      }
    }
  });
});

describe("« réduire les animations »", () => {
  const still = (trip: SwimTrip, now: number, at = now): Pose[] =>
    posesAt(trip, now, { at, isStill: true });

  it("les cellules ne battent pas : seule l'heure du jeu les place", () => {
    const trip = tripOf();
    for (const now of [0, 20_000, 65_000, 100_000]) {
      expect(still(trip, now, 1)).toEqual(still(trip, now, 987_654));
    }
  });

  it("elles sont à leur vraie place, bien tournées, et avancent par pas", () => {
    const trip = tripOf();
    const [slow, live] = [middle(still(trip, 30_000)), middle(posesAt(trip, 30_000))];
    expect(Math.hypot(slow.x - live.x, slow.y - live.y)).toBeLessThan(15);
    expect(still(trip, 30_000)).toEqual(still(trip, 30_050));
    expect(still(trip, 30_000)).not.toEqual(still(trip, 45_000));
    for (const now of [30_000, 100_000]) {
      expect(still(trip, now).some(({ isMoving }) => isMoving)).toBe(false);
      expect(posesAt(trip, now).every(({ isMoving }) => isMoving)).toBe(true);
    }
  });
});

describe("une récolte", () => {
  const trip = (now: number): Pose[] =>
    posesAt(tripOf({ party: null, load: "sugar", times: { ...TIMES, leavesAt: OUT_MS } }), now);

  it("une seule bulle, vide à l'aller, chargée au retour, jamais au combat", () => {
    expect(trip(30_000)).toMatchObject([{ who: "bubble", load: null }]);
    expect(trip(90_000)).toMatchObject([{ who: "bubble", load: "sugar" }]);
  });
});
