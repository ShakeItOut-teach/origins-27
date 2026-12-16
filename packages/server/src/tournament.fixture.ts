/**
 * Un exemple figé d'une entrée du tournoi des APEX, telle que `fins_de_saison.tournoi` la garde
 * (ADR 0111). Écrit une fois le 15/12/2026 et jamais refait : tant que des entrées sont gardées
 * (30 jours après la fin d'une saison), le serveur doit toujours le relire et le moteur le jouer
 * (règle B-20).
 */
export const TOURNAMENT_ENTRY_ROW = {
  slot: 6,
  name: "Thermomonas originis",
  lineage: "tyrannosaur",
  banner: "aby",
  human: true,
  landedAt: 1801000000000,
  troops: {
    hunter: 120,
    armored: 0,
    swift: 0,
    toxic: 12,
    guardian: 30,
    scout: 0,
    carrier: 0,
    rotifer: 0,
    tardigrade: 0,
    copepod: 0,
    salp: 0,
    chaetognath: 0,
    ostracod: 0,
    krill: 0,
    larvacean: 0,
    eurypterid: 0,
    trilobite: 0,
    conodont: 0,
    nautiloid: 0,
  },
  paths: { breath: null, sense: null, body: null },
  attackPercent: 15,
  defensePercent: 10,
  lossesPercent: 5,
  wall: 40,
  apex: { attack: 900, defense: 300 },
  hero: { attack: 60, defense: 60 },
} as const;
