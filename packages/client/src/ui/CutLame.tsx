import type { PlayerState } from "@o27/core";
import { useRef } from "react";
import { planeSize, pxPlane, toCell } from "../game/cutLayout";
import type { Point } from "../game/cutLayout";
import type { Being } from "../game/cutCrowd";
import type { CutScene } from "../game/cutScene";
import { zoomLevel } from "../game/cutZoom";
import { useWaterHold } from "../game/useWaterHold";
import type { Lang } from "../game/text";
import { CutBand, CutBandName } from "./CutBand";
import { CutMarks } from "./CutMarks";
import { CutMine } from "./CutMine";
import type { CutOpen } from "./CutSheets";

interface Props {
  readonly scene: CutScene;
  readonly k: number;
  /** Dézoomée : tous les êtres de l'océan. */
  readonly beings: readonly Being[];
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly mark: Point | null;
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
  /** Le menu de la carte est-il ouvert ? Votre cellule le dit à voix haute (F-11). */
  readonly menuShown: boolean;
  /** Un doigt gardé sur l'eau (ou le clic droit) : la case touchée ; `null` s'il ne fait rien. */
  readonly onPick: ((cell: Point) => void) | null;
}

/**
 * La coupe elle-même (ADR 0143) : ses zones, vos cibles, vos marques, et par-dessus, le nom de
 * chaque zone, que rien ne couvre. L'eau se garde du doigt : la
 * case touchée s'ouvre en « Se déplacer ici » (l'ancienne carte la choisissait d'un toucher ; la
 * coupe préfère l'appui long, goût du propriétaire). Le clavier passe par « Aller à ».
 */
export function CutLame(props: Props) {
  const { scene, k, state, lang } = props;
  const level = zoomLevel(k);
  const size = planeSize(scene.frame, k);
  const lame = useRef<HTMLDivElement>(null);
  const { onPick } = props;
  useWaterHold(
    lame,
    onPick === null
      ? null
      : (local) => {
          onPick(toCell(scene.frame, pxPlane(scene.frame, k, local)));
        },
  );
  return (
    <div
      ref={lame}
      className={`cut-lame is-${level}`}
      style={{ width: `${String(size.width)}px`, height: `${String(size.height)}px` }}
    >
      {scene.bands.map((band) => (
        <CutBand
          key={band.zone}
          band={band}
          frame={scene.frame}
          k={k}
          state={state}
          lang={lang}
          world={props.world}
          onRise={() => {
            props.onOpen({ type: "rise" });
          }}
        />
      ))}
      <CutMarks
        {...scene}
        k={k}
        level={level}
        state={state}
        lang={lang}
        mark={props.mark}
        onMove={props.onPick}
      />
      <CutMine {...props} {...scene} frame={scene.frame} level={level} />
      {props.world &&
        scene.bands.map((band) => (
          <CutBandName key={band.zone} band={band} frame={scene.frame} k={k} lang={lang} />
        ))}
    </div>
  );
}
