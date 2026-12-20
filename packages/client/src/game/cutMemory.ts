/**
 * Ce que la coupe retient sur l'appareil (ADR 0143) : la dernière zone vue et si l'océan a déjà
 * été vu ouvert (pour mettre en scène une remontée ou l'océan qui s'ouvre une seule fois), la vue
 * choisie (la coupe ou le tableau) et si les astuces des appuis longs ont servi. Rien ne compte pour le
 * jeu. Une valeur absente, ancienne ou abîmée rend les choix de départ ; un appareil qui refuse
 * d'écrire garde le choix le temps de l'ouverture (règle F-19).
 */
export const CUT_MEMORY_KEY = "o27.coupe.v1";

export type CutView = "cut" | "table";

export interface CutMemory {
  /** La zone où était le joueur à sa dernière visite de la carte ; `null` avant la première. */
  readonly zone: number | null;
  /** L'océan a déjà été vu ouvert. */
  readonly world: boolean;
  readonly view: CutView;
  /** L'appui long sur sa cellule a déjà servi : l'astuce se tait. */
  readonly held: boolean;
  /** L'appui long sur l'eau (choisir une case où déménager) a déjà servi : son astuce se tait. */
  readonly picked: boolean;
}

export const CUT_MEMORY_DEFAULT: CutMemory = {
  zone: null,
  world: false,
  view: "cut",
  held: false,
  picked: false,
};

type Shelf = Pick<Storage, "getItem" | "setItem">;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Ce que l'appareil a écrit ; `null` s'il n'y a rien, ou rien de lisible. */
function readRaw(shelf: Shelf | null): unknown {
  try {
    return JSON.parse(shelf?.getItem(CUT_MEMORY_KEY) ?? "null");
  } catch {
    return null;
  }
}

export function readCutMemory(shelf: Shelf | null): CutMemory {
  const raw = readRaw(shelf);
  if (!isRecord(raw)) return CUT_MEMORY_DEFAULT;
  const zone = raw.zone;
  return {
    zone: typeof zone === "number" && Number.isInteger(zone) && zone >= 0 ? zone : null,
    world: raw.world === true,
    view: raw.view === "table" ? "table" : "cut",
    held: raw.held === true,
    picked: raw.picked === true,
  };
}

/** Écrit ; vrai si l'appareil l'a gardé. */
export function saveCutMemory(shelf: Shelf | null, memory: CutMemory): boolean {
  try {
    shelf?.setItem(CUT_MEMORY_KEY, JSON.stringify(memory));
    return shelf !== null;
  } catch {
    return false;
  }
}

/** Ce que la coupe met en scène à cette visite : une remontée, l'océan qui s'ouvre, ou rien. */
export type CutMoment =
  | { readonly type: "ascent"; readonly from: number; readonly to: number }
  | { readonly type: "ocean" }
  | null;

/**
 * Une remontée se joue quand la zone est plus haute qu'à la dernière visite ; l'océan qui s'ouvre,
 * la première fois qu'on le voit ouvert, si l'on avait déjà vu la goutte. Un joueur qui n'a jamais
 * ouvert la carte n'a rien à voir changer.
 */
export function cutMoment(memory: CutMemory, zone: number, world: boolean): CutMoment {
  if (memory.zone === null) return null;
  if (world && !memory.world) return { type: "ocean" };
  if (zone > memory.zone) return { type: "ascent", from: memory.zone, to: zone };
  return null;
}
