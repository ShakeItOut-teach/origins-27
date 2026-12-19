import { seasonDatesIn } from "./saison";

// Un fichier par monde : la CI les joue en parallèle (ADR 0142).
seasonDatesIn({ seed: 1, worldSeed: 11, slot: 3 });
