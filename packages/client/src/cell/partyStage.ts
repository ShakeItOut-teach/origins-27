import type { Party } from "../game/hatchParty";
import { giantPose, partyActors } from "../game/hatchMotion";
import type { Actor, PartyBox, Pose } from "../game/hatchMotion";
import { drawPlankton } from "./plankton";
import type { Plankton } from "./plankton";

export interface PartyInks {
  readonly bone: string;
  readonly ink: string;
  readonly tones: readonly string[];
}

export interface PartyScene {
  readonly canvas: HTMLCanvasElement;
  readonly party: Party;
  readonly inks: PartyInks;
  readonly durationMs: number;
  readonly density: number;
  readonly giant: HTMLImageElement | null;
}

export interface PartyStage {
  readonly resize: (box: PartyBox) => void;
  readonly settle: () => void;
  readonly stop: () => void;
}

const MAX_DENSITY = 2;
const GIANT_ALPHA = 0.55;

type Sprites = Map<string, HTMLCanvasElement>;

const spriteKey = (figure: Plankton, tone: number): string => `${figure}:${String(tone)}`;

function spritesOf(actors: readonly Actor[], inks: PartyInks, density: number): Sprites {
  const sizes = new Map<string, { figure: Plankton; tone: number; size: number }>();
  for (const { figure, tone, size } of actors) {
    const key = spriteKey(figure, tone);
    const known = sizes.get(key);
    if (known === undefined || known.size < size) sizes.set(key, { figure, tone, size });
  }
  const sprites: Sprites = new Map();
  for (const [key, { figure, tone, size }] of sizes) {
    const sprite = document.createElement("canvas");
    const side = Math.ceil(size * density);
    sprite.width = side;
    sprite.height = side;
    const ctx = sprite.getContext("2d");
    if (ctx === null) continue;
    const tint = inks.tones[tone % inks.tones.length] ?? inks.bone;
    drawPlankton(ctx, figure, { bone: inks.bone, ink: inks.ink, tint }, side);
    sprites.set(key, sprite);
  }
  return sprites;
}

interface Role {
  readonly actor: Actor;
  readonly sprite: HTMLCanvasElement | undefined;
}

function touches({ x, y }: Pose, size: number, box: PartyBox): boolean {
  const reach = size * Math.SQRT1_2;
  return x + reach > 0 && x - reach < box.width && y + reach > 0 && y - reach < box.height;
}

export function openPartyStage(scene: PartyScene): PartyStage {
  const { canvas, party, inks, durationMs, giant } = scene;
  const ctx = canvas.getContext("2d");
  const density = Math.min(MAX_DENSITY, Math.max(1, scene.density));
  const giantAt: Pose = { x: 0, y: 0, angle: 0, alpha: 0 };
  let box: PartyBox | null = null;
  let cast: Role[] = [];
  let sprites: Sprites = new Map();
  let frame = 0;
  let start: number | null = null;
  let at = 0;
  let done = durationMs <= 0;

  const put = (image: CanvasImageSource, pose: Pose, width: number, height: number): void => {
    if (ctx === null) return;
    const cos = Math.cos(pose.angle) * density;
    const sin = Math.sin(pose.angle) * density;
    ctx.globalAlpha = pose.alpha;
    ctx.setTransform(cos, sin, -sin, cos, pose.x * density, pose.y * density);
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
  };
  const paint = (): void => {
    if (ctx === null || box === null) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const { actor, sprite } of cast) {
      const { pose, size } = actor;
      actor.place(at, pose);
      if (sprite !== undefined && pose.alpha > 0 && touches(pose, size, box))
        put(sprite, pose, size, size);
    }
    if (giant === null || !giant.complete || giant.naturalWidth === 0) return;
    const width = Math.min(620, box.width * 1.15);
    giantPose(at, box, width, giantAt);
    if (giantAt.alpha === 0) return;
    giantAt.alpha = GIANT_ALPHA;
    put(giant, giantAt, width, (width * giant.naturalHeight) / giant.naturalWidth);
  };
  const step = (now: number): void => {
    start ??= now;
    at = Math.min(1, (now - start) / durationMs);
    done = at >= 1;
    paint();
    frame = done ? 0 : requestAnimationFrame(step);
  };
  const rest = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  return {
    resize: (next) => {
      box = next;
      canvas.width = Math.round(next.width * density);
      canvas.height = Math.round(next.height * density);
      const actors = partyActors(party, next);
      if (sprites.size === 0) sprites = spritesOf(actors, inks, density);
      cast = actors.map((actor) => ({
        actor,
        sprite: sprites.get(spriteKey(actor.figure, actor.tone)),
      }));
      if (done) at = 1;
      else if (frame === 0) frame = requestAnimationFrame(step);
      paint();
    },
    settle: () => {
      rest();
      done = true;
      at = 1;
      paint();
    },
    stop: rest,
  };
}
