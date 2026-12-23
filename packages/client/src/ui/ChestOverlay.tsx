import type { TextKey } from "@o27/data";
import { useEffect, useId, useRef, useState } from "react";
import { chestGains } from "../game/chestGains";
import type { ChestLoot } from "../game/chestLoot";
import type { ChestTone } from "../game/chestTitle";
import { lootLaunches, sendLootHome } from "../game/lootFlight";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useChestShake } from "../game/useChestShake";
import type { ChestOpener } from "../game/useChestShake";
import { ChestActs } from "./ChestActs";
import { ChestItems } from "./ChestItems";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { SporeChest } from "./SporeChest";
import "./ChestOverlay.css";

export type { ChestTone };

interface Props {
  readonly lang: Lang;
  readonly title: string;
  readonly tone: ChestTone;
  readonly waiting: number;
  readonly onOpen: ChestOpener;
  readonly onOpenAll?: ChestOpener;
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
  const { lang, title, tone, waiting, onOpen, onOpenAll } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const titleId = useId();
  const [shown] = useState({ title, tone });
  const { shaking, loot, all, refused, touch } = useChestShake();
  const box = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const done = loot !== null || refused;
  const more = loot !== null && waiting > 0;
  useEffect(() => {
    if (done) main.current?.focus();
  }, [done, more]);
  const leave = (then: () => void) => (): void => {
    if (loot !== null) sendHome(loot, list.current);
    then();
  };
  const close = { label: t("action.close"), onClose: leave(props.onClose) };
  const gained = loot === null ? [] : chestGains(lang, loot).map(({ fact }) => fact.label);
  return (
    <Dialog
      veilClassName="veil chest-veil"
      className={`chest-stage is-${shown.tone}${loot !== null ? " is-open" : ""}${shaking ? " is-shaking" : ""}`}
      testId="chest-overlay"
      titleId={titleId}
      close={close}
      initialFocus={box}
    >
      <GlyphClose {...close} />
      <h2 id={titleId} className="chest-title" data-testid="chest-title">
        {all === null ? shown.title : fillText(t("chest.allOpened"), { n: all })}
      </h2>
      <p className="voice-only" role="status" data-testid="chest-said">
        {refused ? t("chest.refused") : gained.join(", ")}
      </p>
      <button
        ref={box}
        type="button"
        className="chest-box"
        aria-label={t("action.openChest")}
        disabled={done}
        data-testid="chest-box"
        onClick={() => {
          touch(onOpen, false);
        }}
      >
        <SporeChest />
      </button>
      {loot === null ? (
        <p className="chest-hint" data-testid="chest-hint">
          {t(refused ? "chest.refused" : "chest.tap")}
        </p>
      ) : (
        <ChestItems loot={loot} lang={lang} list={list} />
      )}
      {!done && waiting > 1 && onOpenAll !== undefined && (
        <button
          type="button"
          className="button button-quiet"
          data-testid="chest-open-all"
          onClick={() => {
            touch(onOpenAll, true);
          }}
        >
          {fillText(t("action.openAllChests"), { n: waiting })}
        </button>
      )}
      {done && (
        <ChestActs
          lang={lang}
          waiting={more ? waiting : 0}
          main={main}
          onNext={leave(props.onNext)}
          onClose={close.onClose}
        />
      )}
    </Dialog>
  );
}
