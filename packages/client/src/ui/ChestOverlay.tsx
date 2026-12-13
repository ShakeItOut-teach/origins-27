import type { TextKey } from "@o27/data";
import { useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { ChestLoot } from "../game/chestLoot";
import { lootLaunches, sendLootHome } from "../game/lootFlight";
import { fillText } from "../game/researchTree";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { SporeChest } from "./SporeChest";

/** D'où vient le coffre : sa couleur en dépend. */
export type ChestTone =
  "quest" | "challenge" | "league" | "leviathan" | "contest" | "apex" | "gift";

interface Props {
  readonly lang: Lang;
  readonly title: string;
  readonly tone: ChestTone;
  /** Coffres qui attendent encore (celui-ci compris tant qu'il est fermé). */
  readonly waiting: number;
  /** Le joueur touche le coffre : on envoie l'ordre, et on rend ce qu'il contenait. */
  readonly onOpen: () => ChestLoot | null;
  /** Ouvre tous les coffres qui attendent et rend ce qu'ils ont donné ensemble (QV-09). */
  readonly onOpenAll?: () => ChestLoot | null;
  readonly onNext: () => void;
  readonly onClose: () => void;
}

/** Une ligne du butin ; `flies` : elle part vers son compteur quand le coffre se referme. */
interface LootItem {
  readonly key: string;
  readonly node: ReactNode;
  readonly flies: boolean;
}

/** Les lignes du butin : chaque ressource, l'énergie, puis les accélérateurs (qui vont au stock). */
export function lootItems(loot: ChestLoot, lang: Lang): LootItem[] {
  const gain = (key: TextKey, n: string): string => fillText(translate(lang, key), { n });
  const items: LootItem[] = [];
  for (const id of ["sugar", "bricks", "proteins"] as const) {
    if (loot[id] > 0) {
      items.push({
        key: id,
        flies: true,
        node: (
          <>
            <ResourceIcon id={id} />
            {gain("chest.gain", formatAmount(loot[id], lang))}
          </>
        ),
      });
    }
  }
  if (loot.energy > 0) {
    items.push({
      key: "energy",
      flies: true,
      node: (
        <>
          <EnergyIcon />
          {gain("chest.gainEnergy", String(loot.energy))}
        </>
      ),
    });
  }
  if (loot.boosts > 0) {
    items.push({
      key: "boosts",
      flies: false,
      node: gain("chest.gainBoost", String(loot.boosts)),
    });
  }
  return items;
}

/**
 * Un coffre à ouvrir : un champignon, son voile fermé. Le joueur le touche, le chapeau se
 * soulève, les spores s'échappent, et ce qu'il contenait en sort. Refermé, son butin vole
 * jusqu'aux compteurs (retour du 13/12/2026). Ce n'est que de l'affichage : le contenu est fixé par
 * le moteur avant l'ouverture.
 */
export function ChestOverlay(props: Props) {
  const { lang, title, tone, waiting, onOpen, onOpenAll, onNext, onClose } = props;
  const t = (key: TextKey): string => translate(lang, key);
  // Le titre est figé à l'apparition : après l'ouverture, la liste des coffres a déjà avancé.
  const [shown] = useState({ title, tone });
  const [loot, setLoot] = useState<ChestLoot | null>(null);
  // Combien de coffres ont été ouverts d'un geste ; `null` pour un seul coffre.
  const [all, setAll] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  /** Le butin part vers ses compteurs, d'où il est écrit, puis la scène fait ce qu'on lui demande. */
  const leave = (then: () => void): void => {
    if (loot !== null) {
      sendLootHome(
        lootLaunches(loot, (kind) => {
          const item = list.current?.querySelector(`[data-flight="${kind}"]`);
          if (item === null || item === undefined) return null;
          const box = item.getBoundingClientRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        }),
      );
    }
    then();
  };
  const open = (opener: () => ChestLoot | null, count: number | null): void => {
    if (loot !== null) return;
    const found = opener();
    if (found === null) onClose();
    else {
      setLoot(found);
      setAll(count);
    }
  };
  const items = loot === null ? [] : lootItems(loot, lang);
  return (
    <div
      className="veil chest-veil"
      onClick={() => {
        leave(onClose);
      }}
    >
      <div
        className={`chest-stage is-${shown.tone}${loot !== null ? " is-open" : ""}`}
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
            open(onOpen, null);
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
                  open(onOpenAll, waiting);
                }}
              >
                {t("action.openAllChests").replace("{n}", String(waiting))}
              </button>
            )}
          </>
        ) : (
          <>
            <ul className="chest-items" data-testid="chest-items" ref={list}>
              {items.map((item, index) => (
                <li
                  key={item.key}
                  data-flight={item.flies ? item.key : undefined}
                  style={{ "--chest-order": index } as CSSProperties}
                >
                  {item.node}
                </li>
              ))}
            </ul>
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
