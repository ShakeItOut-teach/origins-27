import { useLayoutEffect, useMemo, useRef } from "react";
import { friendUrl } from "../game/friendLink";
import { friendsText } from "../game/friendsText";
import type { PlayerLook } from "../game/playerLook";
import { QR_FACE, qrGrid, qrHole } from "../game/qr";
import type { QrGrid } from "../game/qr";
import type { Lang } from "../game/text";
import { PlayerFace } from "./PlayerFace";
import "./FriendQr.css";

const DOT = 16;
const MARGIN = 4;

export function drawQr(canvas: HTMLCanvasElement, grid: QrGrid): void {
  const pen = canvas.getContext("2d");
  if (pen === null) return;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = getComputedStyle(canvas).color;
  grid.forEach((row, r) => {
    row.forEach((dark, c) => {
      if (dark && !qrHole(grid, r, c))
        pen.fillRect((c + MARGIN) * DOT, (r + MARGIN) * DOT, DOT, DOT);
    });
  });
}

export function FriendQr(props: {
  readonly lang: Lang;
  readonly code: string;
  readonly look: PlayerLook;
}) {
  const { lang, code, look } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useMemo(() => qrGrid(friendUrl(code)), [code]);
  const side = grid.length + 2 * MARGIN;
  useLayoutEffect(() => {
    if (canvas.current !== null) drawQr(canvas.current, grid);
  }, [grid]);
  return (
    <div className="friend-qr">
      <div className="friend-qr-paper">
        <canvas
          ref={canvas}
          width={side * DOT}
          height={side * DOT}
          role="img"
          aria-label={friendsText(lang, "friends.qr.name")}
          data-testid="friends-qr"
        />
        <span
          className="friend-qr-face"
          style={{ width: `${String(((QR_FACE - 2) * 100) / side)}%` }}
          aria-hidden="true"
        >
          <PlayerFace look={look} size="case" />
        </span>
      </div>
      <p>{friendsText(lang, "friends.qr.scan")}</p>
    </div>
  );
}
