import type { OrganelleId } from "@o27/data";
import { makeLivingPainter } from "../cell/livingPaint";
import type { LivingPainter, LivingPose, Tint } from "../cell/livingPaint";
import { LIVING_ART, LIVING_BOARD, LIVING_IDS } from "../cell/livingShader";
import { recordCrash } from "./crash";
import { pageCovered } from "./screenBusy";
import { tokenMs } from "./tokens";

const FRAME_MS = 1000 / 15;
const LONGEST_MS = 100;
export const WASH_STRENGTH = 0.45;
const BARE: Tint = [0, 0, 0, 0];

interface Seat extends LivingPose {
  readonly canvas: HTMLCanvasElement;
  readonly image: HTMLImageElement;
  tint: Tint;
  force: number;
  isReady: boolean;
  isSeen: boolean;
}

export interface LivingSlide {
  readonly set: (on: boolean) => void;
  readonly stop: () => void;
}

const sideOf = (image: HTMLImageElement | undefined): number =>
  (image?.width ?? LIVING_ART) * devicePixelRatio < LIVING_ART / 2
    ? LIVING_BOARD / 2
    : LIVING_BOARD;

const isLoaded = (image: HTMLImageElement): boolean => image.complete && image.naturalWidth > 0;

function tintOf(canvas: HTMLCanvasElement, board: CanvasRenderingContext2D): Tint {
  const wash = getComputedStyle(canvas).getPropertyValue("--slide-wash").trim();
  if (wash === "") return BARE;
  board.fillStyle = wash;
  const said = board.fillStyle;
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map(
    (at) => Number.parseInt(said.slice(at, at + 2), 16) / 255,
  );
  return [red, green, blue, WASH_STRENGTH];
}

function seatOf(canvas: HTMLCanvasElement): Seat | null {
  const id = LIVING_IDS.find((one) => one === (canvas.dataset.living as OrganelleId));
  const image = canvas.parentElement?.querySelector("img") ?? null;
  const board = canvas.getContext("2d");
  if (id === undefined || image === null || board === null) return null;
  return { id, canvas, image, board, tint: BARE, force: 0, isReady: false, isSeen: false };
}

class Living implements LivingSlide {
  private seats: Seat[] = [];
  private painter: LivingPainter | null = null;
  private isOn = false;
  private rests: "no" | "lost" | "broken" = "no";
  private frame = 0;
  private due = 0;
  private last: number | null = null;
  private seconds = 0;
  private side = LIVING_BOARD;
  private readonly rise = tokenMs("--dur-appear");
  private readonly sight: IntersectionObserver;
  private readonly covers: MutationObserver;

  constructor(
    private readonly plate: HTMLElement,
    private readonly make: typeof makeLivingPainter,
  ) {
    this.sight = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries)
        for (const seat of this.seats) if (seat.canvas === target) seat.isSeen = isIntersecting;
      this.measure();
      this.look();
    });
    this.covers = new MutationObserver(this.look);
    document.addEventListener("visibilitychange", this.back);
  }

  set(on: boolean): void {
    if (on && !this.isOn) {
      this.covers.observe(document.body, { childList: true, subtree: true });
      this.revive();
    }
    if (!on) this.covers.disconnect();
    this.isOn = on;
    if (on) this.seat();
    this.look();
    if (on && this.frame === 0 && this.painter !== null) this.draw(0);
  }

  stop(): void {
    this.isOn = false;
    this.look();
    this.covers.disconnect();
    this.sight.disconnect();
    document.removeEventListener("visibilitychange", this.back);
    for (const { image } of this.seats) image.removeEventListener("load", this.look);
    this.painter?.stop();
    this.still();
  }

  private seat(): void {
    const boards = [...this.plate.querySelectorAll<HTMLCanvasElement>("canvas[data-living]")];
    for (const { canvas, image } of this.seats)
      if (!boards.includes(canvas)) {
        this.sight.unobserve(canvas);
        image.removeEventListener("load", this.look);
      }
    this.seats = boards.flatMap((canvas) => {
      const seat = this.seats.find((one) => one.canvas === canvas) ?? this.welcome(canvas);
      if (seat === null) return [];
      seat.tint = tintOf(canvas, seat.board);
      return [seat];
    });
    this.measure();
  }

  private welcome(canvas: HTMLCanvasElement): Seat | null {
    const seat = seatOf(canvas);
    if (seat === null) return null;
    this.sight.observe(canvas);
    if (!isLoaded(seat.image)) seat.image.addEventListener("load", this.look);
    return seat;
  }

  private measure(): void {
    this.side = sideOf(this.seats[0]?.image);
  }

  private revive(): void {
    if (this.rests === "lost") this.rests = "no";
  }

  private readonly back = (): void => {
    if (!document.hidden) this.revive();
    this.look();
  };

  private readonly look = (): void => {
    const runs =
      this.isOn &&
      this.rests === "no" &&
      this.seats.some(({ isSeen, image }) => isSeen && isLoaded(image)) &&
      !pageCovered(document);
    if (runs && this.frame === 0) {
      this.last = null;
      this.frame = requestAnimationFrame(this.tick);
    } else if (!runs && this.frame !== 0) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  };

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    if (now < this.due) return;
    this.due = Math.max(this.due + FRAME_MS, now);
    const lasted = this.last === null ? 0 : Math.min(now - this.last, LONGEST_MS);
    this.last = now;
    this.seconds += lasted / 1000;
    try {
      this.painter ??= this.make(this.lost);
      if (this.painter === null) this.rest("broken");
      else {
        this.loadNext(this.painter);
        this.draw(lasted);
      }
    } catch {
      recordCrash("dessin_casse");
      this.rest("broken");
    }
  };

  private loadNext(painter: LivingPainter): void {
    const next = this.seats.find((one) => one.isSeen && !one.isReady && isLoaded(one.image));
    if (next === undefined) return;
    painter.load(next.id, next.image);
    next.isReady = true;
  }

  private draw(lasted: number): void {
    for (const seat of this.seats) {
      if (seat.canvas.dataset.on !== undefined)
        seat.force = Math.min(1, seat.force + lasted / this.rise);
      if (seat.isReady && seat.isSeen && seat.canvas.width !== this.side) {
        seat.canvas.width = this.side;
        seat.canvas.height = this.side;
      }
    }
    this.painter?.paint(this.seats, this.seconds, this.side);
    for (const { canvas, isReady, isSeen } of this.seats)
      if (isReady && isSeen && canvas.dataset.on === undefined) canvas.dataset.on = "";
  }

  private readonly lost = (): void => {
    recordCrash("webgl_perdu");
    this.rest("lost");
  };

  private rest(why: "lost" | "broken"): void {
    this.rests = why;
    this.look();
    this.still();
  }

  private still(): void {
    this.painter = null;
    for (const seat of this.seats) {
      seat.force = 0;
      seat.isReady = false;
      delete seat.canvas.dataset.on;
    }
  }
}

export function startLiving(plate: HTMLElement, make = makeLivingPainter): LivingSlide {
  return new Living(plate, make);
}
