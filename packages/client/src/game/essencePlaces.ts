export interface EssencePlace {
  readonly x: number;
  readonly y: number;
}

const STEP = 0.4;
const SPREAD = 2.5;
const RIM = 0.44;

export function essencePlaces(count: number): EssencePlace[] {
  const step = count > 1 ? Math.min(STEP, SPREAD / (count - 1)) : 0;
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 2 + (index - (count - 1) / 2) * step;
    return { x: 0.5 + Math.cos(angle) * RIM, y: 0.5 + Math.sin(angle) * RIM };
  });
}
