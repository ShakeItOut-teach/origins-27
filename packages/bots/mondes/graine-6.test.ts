import { seasonDatesIn } from "./saison";

// Un fichier par monde : la CI les joue en parallèle (ADR 0142).
seasonDatesIn({ seed: 6, worldSeed: 66, slot: 3 });
