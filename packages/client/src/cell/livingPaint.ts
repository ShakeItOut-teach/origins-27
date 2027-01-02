import type { OrganelleId } from "@o27/data";
import { LIVING_BOARD, LIVING_FRAGMENT, LIVING_IDS, LIVING_VERTEX } from "./livingShader";

const PHASE = 1.7;
const COLUMNS = 4;
const ROWS = Math.ceil(LIVING_IDS.length / COLUMNS);
const CORNERS = [-1, -1, 1, -1, -1, 1, 1, 1];

export type Tint = readonly [red: number, green: number, blue: number, strength: number];

export interface LivingPose {
  readonly id: OrganelleId;
  readonly board: CanvasRenderingContext2D;
  readonly isReady: boolean;
  readonly isSeen: boolean;
  readonly force: number;
  readonly tint: Tint;
}

export interface LivingPainter {
  readonly load: (id: OrganelleId, image: HTMLImageElement) => void;
  readonly paint: (poses: readonly LivingPose[], seconds: number, side: number) => void;
  readonly stop: () => void;
}

function compile(gl: WebGLRenderingContext): WebGLProgram {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, LIVING_VERTEX],
    [gl.FRAGMENT_SHADER, LIVING_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (shader === null) throw new Error("dessin refusé");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.bindAttribLocation(program, 0, "v");
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) throw new Error("dessin refusé");
  gl.useProgram(program);
  return program;
}

function prepare(gl: WebGLRenderingContext): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CORNERS), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.clearColor(0, 0, 0, 0);
}

function textureOf(gl: WebGLRenderingContext, image: HTMLImageElement): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return texture;
}

export function makeLivingPainter(onLost: () => void): LivingPainter | null {
  const sheet = document.createElement("canvas");
  sheet.width = COLUMNS * LIVING_BOARD;
  sheet.height = ROWS * LIVING_BOARD;
  const gl = sheet.getContext("webgl", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (gl === null) return null;
  const program = compile(gl);
  prepare(gl);
  const [time, force, kind, tint] = ["t", "f", "k", "l"].map((name) =>
    gl.getUniformLocation(program, name),
  ) as [WebGLUniformLocation, WebGLUniformLocation, WebGLUniformLocation, WebGLUniformLocation];
  const textures = new Map<OrganelleId, WebGLTexture>();
  sheet.addEventListener("webglcontextlost", onLost);

  const draw = (pose: LivingPose, seconds: number, side: number): void => {
    const rank = LIVING_IDS.indexOf(pose.id);
    const row = ROWS - 1 - Math.floor(rank / COLUMNS);
    gl.viewport((rank % COLUMNS) * LIVING_BOARD, row * LIVING_BOARD, side, side);
    gl.bindTexture(gl.TEXTURE_2D, textures.get(pose.id) ?? null);
    gl.uniform1f(time, seconds + rank * PHASE);
    gl.uniform1f(force, pose.force);
    gl.uniform1i(kind, rank);
    gl.uniform4f(tint, ...pose.tint);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const copy = ({ id, board }: LivingPose, side: number): void => {
    const rank = LIVING_IDS.indexOf(id);
    const x = (rank % COLUMNS) * LIVING_BOARD;
    const y = (Math.floor(rank / COLUMNS) + 1) * LIVING_BOARD - side;
    board.globalCompositeOperation = "copy";
    board.drawImage(sheet, x, y, side, side, 0, 0, side, side);
  };
  return {
    load: (id, image) => {
      if (!textures.has(id)) textures.set(id, textureOf(gl, image));
    },
    paint: (poses, seconds, side) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const pose of poses) if (pose.isReady && pose.isSeen) draw(pose, seconds, side);
      for (const pose of poses) if (pose.isReady && pose.isSeen) copy(pose, side);
    },
    stop: () => {
      sheet.removeEventListener("webglcontextlost", onLost);
      for (const texture of textures.values()) gl.deleteTexture(texture);
      textures.clear();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
