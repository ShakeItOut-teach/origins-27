import { seasonDatesIn } from "./saison";

// Un fichier par monde : la CI les joue en parallèle (ADR 0142).
seasonDatesIn({ seed: 5, worldSeed: 55, slot: 31 });
