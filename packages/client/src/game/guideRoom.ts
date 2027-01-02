import { GUIDE_SIZE, WEIGHT, isFree, placeGuide } from "./guidePlace";
import type { Block, Ground, Place } from "./guidePlace";
import { FRAME } from "./tutorialFrame";
import { FIXED_BARS } from "./tutorialReveal";
import type { Span } from "./tutorialReveal";

const LOOK_MS = 200;
const AGAIN_MS = 1_000;
const AROUND = 90;
const FLOAT = 3;
const WORD_GAP = 6;
const PARTS =
  'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="progressbar"], .forecast-scale, .hero-ticks, img, svg';
const BAND = ".guide.is-band";
const VARS = ["turn", "top", "left"].map((name) => `--tuto-guide-${name}`);

const spanOf = ({ left, top, right, bottom }: Span): Span => ({ left, top, right, bottom });

const grown = (box: Span, by: number): Span => ({
  left: box.left - by,
  top: box.top - by,
  right: box.right + by,
  bottom: box.bottom + by,
});

const crosses = (one: Span, other: Span): boolean =>
  one.left < other.right &&
  other.left < one.right &&
  one.top < other.bottom &&
  other.top < one.bottom;

const holds = (outer: Span, inner: Span): boolean =>
  outer.left <= inner.left &&
  outer.top <= inner.top &&
  outer.right >= inner.right &&
  outer.bottom >= inner.bottom;

const isSeen = (element: Element): boolean =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

type Cut = (from: Element, box: Span) => readonly Span[];

function cutBy(bar: Element | null): Cut {
  if (bar === null) return (_, box) => [box];
  const wall = spanOf(bar.getBoundingClientRect());
  return (from, box) => {
    if (bar.contains(from) || !crosses(box, wall)) return [box];
    if (box.top < wall.top) return [{ ...box, bottom: wall.top }];
    return box.bottom > wall.bottom ? [{ ...box, top: wall.bottom }] : [];
  };
}

function textBlocks(root: Element, target: Element, near: Span, cut: Cut): Block[] {
  const words = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const blocks: Block[] = [];
  for (let node = words.nextNode(); node !== null; node = words.nextNode()) {
    const around = node.parentElement;
    if (around === null || (node.textContent ?? "").trim() === "") continue;
    range.selectNodeContents(node);
    const boxes = [...range.getClientRects()]
      .flatMap((box) => cut(around, spanOf(box)))
      .filter((box) => crosses(box, near));
    if (boxes.length === 0 || !isSeen(around)) continue;
    const other = /\d/.test(node.textContent ?? "") ? WEIGHT.part : WEIGHT.text;
    const weight = target.contains(around) ? WEIGHT.own : other;
    const margin = weight === WEIGHT.own ? WORD_GAP : 0;
    blocks.push(...boxes.map((box) => ({ box: grown(box, margin), weight })));
  }
  return blocks;
}

function partBlocks(root: Element, target: Element, near: Span, cut: Cut): Block[] {
  const blocks: Block[] = [];
  const box = grown(near, -AROUND);
  for (const part of root.querySelectorAll(PARTS)) {
    if (part.contains(target)) continue;
    const at = part.getBoundingClientRect();
    const isOwn = target.contains(part);
    if (at.width === 0 || !crosses(at, near) || !isSeen(part)) continue;
    if (!isOwn && holds(at, box)) continue;
    const weight = isOwn ? WEIGHT.own : WEIGHT.part;
    blocks.push(
      ...cut(part, spanOf(at)).map((seen) => ({ box: isOwn ? grown(seen, FLOAT) : seen, weight })),
    );
  }
  return blocks;
}

function roomAround(target: Element): Span {
  const room = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  for (let up = target.parentElement; up !== null && up !== document.body; up = up.parentElement) {
    const { overflowX, overflowY, position } = getComputedStyle(up);
    const box = up.getBoundingClientRect();
    if (overflowX !== "visible") {
      room.left = Math.max(room.left, box.left);
      room.right = Math.min(room.right, box.right);
    }
    if (overflowY !== "visible") {
      room.top = Math.max(room.top, box.top);
      room.bottom = Math.min(room.bottom, box.bottom);
    }
    if (position === "fixed") break;
  }
  return room;
}

export function groundOf(target: Element): Ground {
  const box = spanOf(target.getBoundingClientRect());
  const near = grown(box, AROUND);
  const veil = target.closest(".veil");
  const root = veil ?? document.body;
  const fixed = veil === null ? `${FIXED_BARS}, ${BAND}` : BAND;
  const bars = [...document.querySelectorAll(fixed)]
    .filter((bar) => !bar.contains(target) && isSeen(bar))
    .map((bar) => ({ box: spanOf(bar.getBoundingClientRect()), weight: WEIGHT.part }));
  const cut = cutBy(target.closest(FIXED_BARS));
  const blocks = [
    ...bars.filter((bar) => crosses(bar.box, near)),
    ...partBlocks(root, target, near, cut),
    ...textBlocks(root, target, near, cut),
  ];
  const round = getComputedStyle(target).borderRadius === "50%";
  const size = Number.parseFloat(getComputedStyle(target, "::after").width) || GUIDE_SIZE;
  return { target: box, blocks, room: roomAround(target), round, size };
}

function originOf(target: HTMLElement): { x: number; y: number; scale: number } {
  const box = target.getBoundingClientRect();
  const scale = target.offsetWidth === 0 ? 1 : box.width / target.offsetWidth;
  return {
    x: box.left + target.clientLeft * scale,
    y: box.top + target.clientTop * scale,
    scale,
  };
}

function restOf(target: HTMLElement): Place | null {
  for (const name of VARS) target.style.removeProperty(name);
  const { top, left, rotate } = getComputedStyle(target, "::after");
  const [down, across] = [Number.parseFloat(top), Number.parseFloat(left)];
  if (!Number.isFinite(down) || !Number.isFinite(across)) return null;
  const { x, y, scale } = originOf(target);
  return {
    x: x + (across + GUIDE_SIZE / 2) * scale,
    y: y + (down + GUIDE_SIZE / 2) * scale,
    turn: Number.parseFloat(rotate) || 0,
  };
}

function put(target: HTMLElement, place: Place): void {
  const { x, y, scale } = originOf(target);
  const at = [
    `${String(Math.round(place.turn))}deg`,
    `${String(Math.round((place.y - y) / scale - GUIDE_SIZE / 2))}px`,
    `${String(Math.round((place.x - x) / scale - GUIDE_SIZE / 2))}px`,
  ];
  for (const [rank, name] of VARS.entries()) target.style.setProperty(name, at[rank] ?? "");
}

interface Settled {
  readonly key: string;
  readonly at: number;
  readonly place: Place | null;
}

function moved(place: Place | null, from: string, to: string): Place | null {
  if (place === null) return null;
  const [left = 0, top = 0, width, height] = from.split(" ").map(Number);
  const [x = 0, y = 0, wide, high] = to.split(" ").map(Number);
  if (width !== wide || height !== high) return null;
  return { ...place, x: place.x + x - left, y: place.y + y - top };
}

const keyOf = (element: Element): string => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height].map(Math.round).join(" ");
};

function settle(held: Map<HTMLElement, Settled>): void {
  const now = performance.now();
  for (const target of held.keys()) {
    if (target.hasAttribute(FRAME)) continue;
    for (const name of VARS) target.style.removeProperty(name);
    held.delete(target);
  }
  for (const target of document.querySelectorAll<HTMLElement>(`[${FRAME}]`)) {
    const before = held.get(target);
    const key = keyOf(target);
    if (before?.key === key && now - before.at < AGAIN_MS) continue;
    const ground = groundOf(target);
    const last = before === undefined ? null : moved(before.place, before.key, key);
    if (last !== null && isFree(last, ground)) {
      held.set(target, { key, at: now, place: last });
      continue;
    }
    const rest = restOf(target);
    const place = rest === null ? null : placeGuide(rest, ground);
    held.set(target, { key, at: now, place });
    if (place !== null && place !== rest) put(target, place);
  }
}

export function keepGuideInside(): () => void {
  const held = new Map<HTMLElement, Settled>();
  settle(held);
  const timer = window.setInterval(settle, LOOK_MS, held);
  return () => {
    window.clearInterval(timer);
  };
}
