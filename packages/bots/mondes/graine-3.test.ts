import { seasonDatesIn } from "./saison";

// Un fichier par monde : la CI les joue en parallèle (ADR 0142).
seasonDatesIn({ seed: 3, worldSeed: 33, slot: 12 });
