import type { TextKey } from "@o27/data";
import { useRef, useState } from "react";
import type { ChestLoot } from "../game/chestLoot";
import type { ChestTone } from "../game/chestTitle";
import { lootLaunches, sendLootHome } from "../game/lootFlight";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useChestShake } from "../game/useChestShake";
import { ChestItems } from "./ChestItems";
import { SporeChest } from "./SporeChest";
import "./ChestOverlay.css";

export type { ChestTone };

interface Props {
  readonly lang: Lang;
  readonly title: string;
  readonly tone: ChestTone;
  readonly waiting: number;
  readonly onOpen: () => ChestLoot | null;
  readonly onOpenAll?: () => ChestLoot | null;
  readonly onNext: () => void;
  readonly onClose: () => void;
}

function sendHome(loot: ChestLoot, list: HTMLUListElement | null): void {
  sendLootHome(
    lootLaunches(loot, (kind) => {
      const item = list?.querySelector(`[data-flight="${kind}"]`);
      if (item === null || item === undefined) return null;
      const box = item.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
}

export function ChestOverlay(props: Props) {
  const { lang, title, tone, waiting, onOpen, onOpenAll, onNext, onClose } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const [shown] = useState({ title, tone });
  const { shaking, loot, all, touch } = useChestShake(onClose);
  const list = useRef<HTMLUListElement>(null);
  const leave = (then: () => void): void => {
    if (loot !== null) sendHome(loot, list.current);
    then();
  };
  return (
    <div
      className="veil chest-veil"
      onClick={() => {
        leave(onClose);
      }}
    >
      <div
        className={`chest-stage is-${shown.tone}${loot !== null ? " is-open" : ""}${shaking ? " is-shaking" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={shown.title}
        data-testid="chest-overlay"
        data-open={loot !== null}
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <h2 className="chest-title" data-testid="chest-title">
          {all === null ? shown.title : t("chest.allOpened").replace("{n}", String(all))}
        </h2>
        <button
          type="button"
          className="chest-box"
          aria-label={t("action.openChest")}
          disabled={loot !== null}
          data-testid="chest-box"
          onClick={() => {
            touch(onOpen, null);
          }}
        >
          <SporeChest />
        </button>
        {loot === null ? (
          <>
            <p className="chest-hint" data-testid="chest-hint">
              {t("chest.tap")}
            </p>
            {waiting > 1 && onOpenAll !== undefined && (
              <button
                type="button"
                className="button button-quiet"
                data-testid="chest-open-all"
                onClick={() => {
                  touch(onOpenAll, waiting);
                }}
              >
                {t("action.openAllChests").replace("{n}", String(waiting))}
              </button>
            )}
          </>
        ) : (
          <>
            <ChestItems loot={loot} lang={lang} list={list} />
            <div className="chest-acts">
              {waiting > 0 && (
                <button
                  type="button"
                  className="button"
                  data-testid="chest-next"
                  onClick={() => {
                    leave(onNext);
                  }}
                >
                  {t("action.nextChest").replace("{n}", String(waiting))}
                </button>
              )}
              <button
                type="button"
                className={`button${waiting > 0 ? " button-quiet" : ""}`}
                data-testid="chest-close"
                onClick={() => {
                  leave(onClose);
                }}
              >
                {t("action.continue")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
