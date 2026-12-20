import { seasonDatesIn } from "./saison";

// Un fichier par monde : la CI les joue en parallèle (ADR 0142).
seasonDatesIn({ seed: 2, worldSeed: 22, slot: 7 });
