export interface Specimen {
  readonly specimen: number;
}

export type OrganismName = string | Specimen;

export const isSpecimen = (name: OrganismName | null | undefined): name is Specimen =>
  typeof name === "object" && name !== null;

export const specimenAt = (place: number): Specimen => ({ specimen: place + 1 });
