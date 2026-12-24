import type { Plankton } from "../cell/plankton";
import type { Party } from "./hatchParty";

export interface PartyBox {
  readonly width: number;
  readonly height: number;
  readonly x: number;
  readonly y: number;
  readonly halfWidth: number;
  readonly halfHeight: number;
  readonly mouthX: number;
  readonly mouthY: number;
}

export interface Pose {
  x: number;
  y: number;
  angle: number;
  alpha: number;
}

export interface Actor {
  readonly figure: Plankton;
  readonly size: number;
  readonly tone: number;
  readonly pose: Pose;
  readonly place: (at: number, pose: Pose) => void;
}

const TURN = Math.PI * 2;
const STRIDES = [0.618034, 0.754878, 0.56984, 0.414214, 0.732051, 0.236068] as const;
const SAMPLES = 360;
const SQUARENESS = 2.7;
const FLIGHT = 0.3;
const SETTLED = 0.98;
const CLIMB = 0.18;
const FOOT = 0.09;
const LEAN = 0.75;
const HEADER = 52;
const REACH = 0.62;
const RISE = 60;

const frac = (n: number): number => n - Math.floor(n);
const seed = (index: number, salt: number): number =>
  frac((index + 1) * (STRIDES[salt % STRIDES.length] ?? STRIDES[0]) + salt * 0.37);
const clamp = (n: number): number => Math.min(1, Math.max(0, n));
export const easeOut = (n: number): number => 1 - (1 - n) ** 3;
const easeInOut = (n: number): number => (n < 0.5 ? 4 * n ** 3 : 1 - (-2 * n + 2) ** 3 / 2);
const mix = (from: number, to: number, at: number): number => from + (to - from) * at;

export interface Contour {
  readonly at: (share: number, out: { x: number; y: number; angle: number }) => void;
}

export function contourOf(halfWidth: number, halfHeight: number): Contour {
  const point = (index: number) => {
    const angle = (index / SAMPLES) * TURN;
    const sin = Math.sin(angle);
    const cos = -Math.cos(angle);
    const power = 2 / SQUARENESS;
    return {
      x: Math.sign(sin) * Math.abs(sin) ** power * halfWidth,
      y: Math.sign(cos) * Math.abs(cos) ** power * halfHeight,
    };
  };
  const points = Array.from({ length: SAMPLES + 1 }, (_, index) => point(index));
  const lengths = [0];
  points.forEach((one, index) => {
    const before = points[index - 1];
    if (before === undefined) return;
    lengths.push((lengths[index - 1] ?? 0) + Math.hypot(one.x - before.x, one.y - before.y));
  });
  const total = lengths[SAMPLES] ?? 1;
  return {
    at: (share, out) => {
      const wanted = frac(share) * total;
      let low = 0;
      let high = SAMPLES;
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if ((lengths[middle] ?? 0) <= wanted) low = middle;
        else high = middle;
      }
      const from = points[low];
      const to = points[high];
      if (from === undefined || to === undefined) return;
      const start = lengths[low] ?? 0;
      const part = (wanted - start) / Math.max(1e-6, (lengths[high] ?? total) - start);
      out.x = mix(from.x, to.x, part);
      out.y = mix(from.y, to.y, part);
      out.angle = Math.atan2(to.y - from.y, to.x - from.x);
    },
  };
}

function garlandActors(party: Party, box: PartyBox): Actor[] {
  return party.garlands.flatMap((garland) => {
    const contour = contourOf(box.halfWidth + garland.off, box.halfHeight + garland.off);
    const closed = garland.reach >= 1;
    const foot = closed ? 0 : (garland.foot ?? FOOT);
    const spot = { x: 0, y: 0, angle: 0 };
    return Array.from({ length: garland.count }, (_, index): Actor => {
      const side = index % 2 === 0 ? 1 : -1;
      const rank = Math.floor(index / 2) / Math.max(1, garland.count / 2 - (closed ? 0 : 1));
      const climb = closed
        ? (rank + 1 / garland.count) * 0.5
        : foot + rank * (garland.reach * 0.5 - foot);
      const share = 0.5 + side * climb;
      const lean = garland.figure === "leaf" ? side * LEAN : 0;
      const born = garland.wave + rank * CLIMB;
      return {
        figure: garland.figure,
        size: garland.size,
        tone: garland.tone,
        pose: { x: 0, y: 0, angle: 0, alpha: 0 },
        place: (at, pose) => {
          const flown = clamp((at - born) / Math.min(FLIGHT, SETTLED - born));
          const go = easeOut(flown);
          const slide = garland.turn * (1 - easeInOut(clamp((at - born) / (SETTLED - born))));
          contour.at(share + slide, spot);
          const bend = Math.sin(flown * Math.PI) * side * 46;
          pose.x = mix(box.mouthX, box.x + spot.x, go) + bend;
          pose.y = mix(box.mouthY, box.y + spot.y, go);
          pose.angle = spot.angle + lean + (1 - go) * side * 2.4;
          pose.alpha = clamp(flown * 5);
        },
      };
    });
  });
}

function swarmActors(party: Party, box: PartyBox): Actor[] {
  return party.swarms.flatMap((swarm, salt) =>
    Array.from({ length: swarm.count }, (_, index): Actor => {
      const heading = (seed(index, salt) - 0.5) * Math.PI * 1.25;
      const far = 0.55 + seed(index, salt + 1) * 0.6;
      const born = swarm.wave + seed(index, salt + 2) * 0.12;
      const life = Math.min(0.99 - born, 0.38 + seed(index, salt + 3) * 0.2);
      const sway = seed(index, salt + 4) * TURN;
      const reach = Math.max(box.height, box.width) * (swarm.reach ?? REACH) * far;
      const rise = swarm.rise ?? RISE;
      return {
        figure: swarm.figure,
        size: swarm.size * (0.7 + seed(index, salt + 5) * 0.6),
        tone: swarm.tone,
        pose: { x: 0, y: 0, angle: 0, alpha: 0 },
        place: (at, pose) => {
          const lived = clamp((at - born) / life);
          const go = easeOut(lived);
          pose.x = box.mouthX + Math.sin(heading) * reach * go + Math.sin(lived * 9 + sway) * 9;
          pose.y = box.mouthY - Math.cos(heading) * reach * go - lived * rise;
          pose.angle = swarm.figure === "larva" ? heading : sway + lived * 2;
          pose.alpha = clamp(lived * 8) * (1 - lived ** 3);
        },
      };
    }),
  );
}

function guestActors(party: Party, box: PartyBox): Actor[] {
  return party.guests.map((guest): Actor => {
    const x = box.x + guest.x * Math.min(box.width / 2, box.halfWidth + 230);
    const y = Math.max(
      HEADER + guest.size / 2,
      box.y + guest.y * Math.min(box.y, box.halfHeight + 160),
    );
    const side = Math.sign(guest.x);
    return {
      figure: guest.figure,
      size: guest.size,
      tone: guest.tone,
      pose: { x: 0, y: 0, angle: 0, alpha: 0 },
      place: (at, pose) => {
        const swum = clamp((at - guest.wave) / (SETTLED - guest.wave));
        const go = easeInOut(swum);
        const pulse = Math.sin(swum * Math.PI * 6) * (1 - swum);
        pose.x = x + side * (1 - go) * 60 + pulse * 6;
        pose.y = mix(box.height + guest.size, y, go) - pulse * 10;
        pose.angle = side * (0.12 + pulse * 0.12);
        pose.alpha = clamp(swum * 6);
      },
    };
  });
}

function gatheringActors(party: Party, box: PartyBox): Actor[] {
  return Array.from({ length: party.gathering }, (_, index): Actor => {
    const heading = seed(index, 8) * TURN;
    const far = Math.max(box.width, box.height) * (0.45 + seed(index, 9) * 0.35);
    const born = seed(index, 10) * 0.06;
    const kinds = ["egg", "larva", "bubble"] as const;
    return {
      figure: kinds[index % kinds.length] ?? "egg",
      size: 12 + seed(index, 11) * 12,
      tone: index % 5,
      pose: { x: 0, y: 0, angle: 0, alpha: 0 },
      place: (at, pose) => {
        const drawn = clamp((at - born) / 0.12);
        const left = 1 - drawn ** 2;
        const angle = heading + drawn * 1.6;
        pose.x = box.mouthX + Math.cos(angle) * far * left;
        pose.y = box.mouthY + Math.sin(angle) * far * left;
        pose.angle = angle - Math.PI / 2;
        pose.alpha = drawn >= 1 ? 0 : clamp(drawn * 5);
      },
    };
  });
}

export function partyActors(party: Party, box: PartyBox): Actor[] {
  return [
    ...gatheringActors(party, box),
    ...[...garlandActors(party, box)].reverse(),
    ...guestActors(party, box),
    ...swarmActors(party, box),
  ];
}

export function giantPose(at: number, box: PartyBox, size: number, pose: Pose): void {
  const swum = clamp((at - 0.3) / 0.5);
  pose.x = mix(-size / 2, box.width + size / 2, easeInOut(swum));
  pose.y = box.y - box.halfHeight * 0.1 + Math.sin(swum * TURN) * 26;
  pose.angle = Math.cos(swum * TURN) * 0.05;
  pose.alpha = swum > 0 && swum < 1 ? 1 : 0;
}
