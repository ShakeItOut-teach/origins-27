import type { PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import type { Lang } from "../game/text";
import { useState } from "react";
import type { FaceSize } from "../cell/stillFace";
import { createPart } from "../game/lazyPart";
import { ownCell } from "../game/ownCell";
import { OnDemand } from "./OnDemand";
import { Portrait } from "./Portrait";
import "./TrueCell.css";

const board = createPart(() => import("./TrueCellBoard").then((module) => module.TrueCellBoard));

export function TrueCell(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly size: FaceSize;
}) {
  const { state, lang, size } = props;
  const [isLate] = useState(() => board.read().status !== "ready");
  const drawing = <Portrait {...PLAIN_PORTRAIT} {...ownCell(state)} size={size} />;
  return (
    <OnDemand
      part={board}
      props={{ state, lang, size, before: isLate ? drawing : null }}
      still={() => drawing}
    />
  );
}
