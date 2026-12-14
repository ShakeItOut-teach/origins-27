import type { PreyKind, ResourceId, TroopId } from "@o27/data";
import type { ReactElement } from "react";

export function ResourceIcon({ id }: { readonly id: ResourceId }) {
  if (id === "proteins") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden className="icon-proteins">
        <circle cx="7" cy="7" r="3.5" fill="currentColor" />
        <circle cx="16" cy="9" r="3.5" fill="currentColor" />
        <circle cx="10" cy="16.5" r="3.5" fill="currentColor" />
      </svg>
    );
  }
  return id === "sugar" ? (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden className="icon-sugar">
      <path d="M12 2l8.5 5v10L12 22l-8.5-5V7z" fill="currentColor" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden className="icon-bricks">
      <rect x="3" y="5" width="18" height="6" rx="1" fill="currentColor" />
      <rect x="3" y="13" width="8" height="6" rx="1" fill="currentColor" />
      <rect x="13" y="13" width="8" height="6" rx="1" fill="currentColor" />
    </svg>
  );
}

export function EnergyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="icon-energy">
      <path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor" />
    </svg>
  );
}

const SMALL = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Le dessin de chaque cellule fille. */
const TROOP_ICONS: Readonly<Record<TroopId, ReactElement>> = {
  hunter: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="12" cy="13" r="6" />
      <path d="M12 7V2M9 4l3-2 3 2" />
    </svg>
  ),
  armored: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
  swift: (
    <svg {...SMALL} className="icon-troop">
      <ellipse cx="13" cy="12" rx="7" ry="4" />
      <path d="M2 9h3M1 12h4M2 15h3" />
    </svg>
  ),
  // Un dinoflagellé à cornes : un corps ceinturé, une corne devant, deux derrière.
  toxic: (
    <svg {...SMALL} className="icon-troop">
      <ellipse cx="12" cy="13" rx="5" ry="4.5" />
      <path d="M12 8.5V2M8.5 16l-4 5M15.5 16l4 5M7 13h10" />
    </svg>
  ),
  // Un macrophage : une grosse cellule aux bras qui enveloppent.
  guardian: (
    <svg {...SMALL} className="icon-troop">
      <path d="M6 5c-3 3-3 11 0 14 3 2 9 2 12 0 3-3 3-11 0-14-2 3-4 4-6 4s-4-1-6-4z" />
      <circle cx="12" cy="14" r="2" />
    </svg>
  ),
  // Un trypanosome : un corps effilé qui ondule, prolongé par son flagelle.
  scout: (
    <svg {...SMALL} className="icon-troop">
      <path d="M3 15c3-6 6 4 9-2s5 2 9-5" />
      <path d="M5 17c3-3 6 3 9-1" />
    </svg>
  ),
  // Une noctiluque : un ballon, son tentacule.
  carrier: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="12" cy="10" r="7" />
      <path d="M12 17c0 3 3 3 3 5M9 9h6" />
    </svg>
  ),
  // Un rotifère : un corps en cloche, sa couronne de cils, son pied fourchu.
  rotifer: (
    <svg {...SMALL} className="icon-troop">
      <path d="M7 6c0 6 1 10 5 12 4-2 5-6 5-12z" />
      <path d="M6 5c1-2 3-2 3 0M15 5c0-2 2-2 3 0M12 18v3M12 21l-2 2M12 21l2 2" />
    </svg>
  ),
  // Un tardigrade : un corps dodu en segments, huit pattes courtes.
  tardigrade: (
    <svg {...SMALL} className="icon-troop">
      <path d="M4 12c0-4 3-6 8-6s8 2 8 6-3 5-8 5-8-1-8-5z" />
      <path d="M9 6.5v10M14 6.2v10.6M6 16l-1 4M10 17l-1 4M14 17l1 4M18 16l1 4" />
    </svg>
  ),
  // Un copépode : un corps en goutte, deux longues antennes, une queue fourchue.
  copepod: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 4c3 0 4 3 4 6s-2 6-4 8c-2-2-4-5-4-8s1-6 4-6z" />
      <path d="M9 6C6 5 4 6 2 9M15 6c3-1 5 0 7 3M12 18l-2 4M12 18l2 4" />
    </svg>
  ),
  // Une salpe : un tonneau transparent, cerclé de bandes musculaires.
  salp: (
    <svg {...SMALL} className="icon-troop">
      <rect x="6" y="3" width="12" height="18" rx="6" />
      <path d="M6.5 8h11M6 12h12M6.5 16h11" />
    </svg>
  ),
  // Un chétognathe : un corps en flèche, des crochets à la tête, des nageoires en losange.
  chaetognath: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 2v20M12 4l-3-2M12 4l3-2M12 10l-4 3 4 3 4-3zM12 19l-3 3M12 19l3 3" />
    </svg>
  ),
  // Un ostracode : deux valves en haricot, des antennes qui dépassent.
  ostracod: (
    <svg {...SMALL} className="icon-troop">
      <path d="M4 13c0-5 4-8 9-8s7 3 7 7-3 7-8 7-8-2-8-6z" />
      <path d="M6 13c3-2 9-2 13-1M19 9l3-3M18 7l2-4" />
    </svg>
  ),
  // Du krill : un corps arqué, de longues antennes, des pattes en peigne.
  krill: (
    <svg {...SMALL} className="icon-troop">
      <path d="M4 15c2-6 8-9 14-7 2 1 2 3 0 4-4 1-8 1-10 5" />
      <path d="M18 8l4-4M17 8l1-5M9 13v4M12 12v4M15 12v3" />
    </svg>
  ),
  // Un appendiculaire : un petit corps dans sa logette de mucus, une queue qui bat.
  larvacean: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="11" cy="11" r="8" />
      <circle cx="9" cy="9" r="2" />
      <path d="M10 11c3 1 5 4 9 9" />
    </svg>
  ),
  // Un euryptéride : un corps de scorpion, deux pinces, une queue en pointe.
  eurypterid: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 6c3 0 4 3 4 6s-2 5-4 5-4-2-4-5 1-6 4-6zM12 17v5" />
      <path d="M9 7C7 5 5 5 4 3M15 7c2-2 4-2 5-4M8 11H4M16 11h4M8 14l-3 2M16 14l3 2" />
    </svg>
  ),
  // Un trilobite : trois lobes, des segments, un bouclier sur la tête.
  trilobite: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 3c4 0 7 3 7 9s-3 9-7 9-7-3-7-9 3-9 7-9z" />
      <path d="M9 4v16M15 4v16M5.5 9h13M5 12h14M5.5 15h13M7 18h10" />
    </svg>
  ),
  // Un conodonte : un corps d'anguille, de grands yeux, une nageoire au bout.
  conodont: (
    <svg {...SMALL} className="icon-troop">
      <path d="M3 9c4-4 6 6 10 2s5-5 8-3l-2 3 2 3c-3 1-5-1-8 2s-7 0-10-7z" />
      <circle cx="6" cy="9" r="1" />
    </svg>
  ),
  // Un nautiloïde : une coquille enroulée et cloisonnée, des bras devant.
  nautiloid: (
    <svg {...SMALL} className="icon-troop">
      <path d="M14 20a8 8 0 1 1 6-13" />
      <path d="M14 14a3 3 0 1 1 3-5M20 7l2 4M19 9l1 5M17 10v5M8 6v6M11 5l1 5" />
    </svg>
  ),
  // Les troupes des 27 chemins (RJ-04) : dessins provisoires, jamais montrés tant que la fourche
  // est fermée ; leur dessin définitif revient à l'interface.
  // Une diatomée : une boîte de verre, son couvercle, ses stries.
  diatom: (
    <svg {...SMALL} className="icon-troop">
      <rect x="4" y="7" width="16" height="10" rx="5" />
      <path d="M4 12h16M8 8v8M12 7v10M16 8v8" />
    </svg>
  ),
  // Une Beggiatoa : un long filament en segments.
  beggiatoa: (
    <svg {...SMALL} className="icon-troop">
      <path d="M2 16c4-8 8 4 12-4s6-2 8-6" />
      <path d="M6 12.5l1 1.5M10 12l-1 2M14 12l1-1.5M18 8.5l1 1.5" />
    </svg>
  ),
  // Un Metopus : un cilié tordu, sa frange de cils.
  metopus: (
    <svg {...SMALL} className="icon-troop">
      <path d="M8 4c-3 4 0 7 4 8s6 5 3 8c4-2 6-6 3-9S10 8 8 4z" />
      <path d="M7 6l-2-1M8 9l-3 0M11 12l-2 2" />
    </svg>
  ),
  // Les troupes de la fourche de la perception (RJ-07) : dessins provisoires eux aussi, jamais
  // montrés tant que la fourche est fermée.
  // Un nauplius : une larve en goutte, son œil, ses trois paires de pattes.
  nauplius: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 4c4 0 6 4 6 8s-3 8-6 8-6-4-6-8 2-8 6-8z" />
      <path d="M6 9l-3-2M6 12H2M6 15l-3 2M18 9l3-2M18 12h4M18 15l3 2" />
      <circle cx="12" cy="8" r="1" />
    </svg>
  ),
  // Un Érythropsidinium : une cellule et son grand œil.
  erythropsidinium: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="10" r="3" />
      <path d="M12 18v4" />
    </svg>
  ),
  // Un foraminifère : une coquille en loges, ses filaments qui rayonnent.
  foraminifer: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 12a2 2 0 1 1 2-2 4 4 0 1 1-4 4 6 6 0 1 1 6-6" />
      <path d="M4 4l3 3M20 4l-3 3M4 20l3-3M20 20l-3-3" />
    </svg>
  ),
  // Les troupes de la fourche du corps (RJ-08) : dessins provisoires, jamais montrés tant que la
  // fourche est fermée.
  // Un coccolithophore : une cellule ronde couverte de plaques.
  coccolithophore: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5l3 3M14.5 14.5l3 3M17.5 6.5l-3 3M9.5 14.5l-3 3" />
    </svg>
  ),
  // Un volvox : une sphère, et ses cellules sœurs.
  volvox: (
    <svg {...SMALL} className="icon-troop">
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r="2" />
      <circle cx="15" cy="14" r="2" />
    </svg>
  ),
  // Un cténophore : un corps en ovale, ses rangées de peignes.
  ctenophore: (
    <svg {...SMALL} className="icon-troop">
      <path d="M12 3c4 0 6 4 6 9s-2 9-6 9-6-4-6-9 2-9 6-9z" />
      <path d="M9 6v12M15 6v12" />
    </svg>
  ),
};

/** Les trois cellules filles : une pointe, un bouclier, une flèche. */
export function TroopIcon({ id }: { readonly id: TroopId }) {
  return TROOP_ICONS[id];
}

/** Les trois proies : une masse molle, une masse à piquants, une forme qui file. */
export function PreyIcon({ kind }: { readonly kind: PreyKind }) {
  switch (kind) {
    case "soft":
      return (
        <svg {...SMALL} className="icon-prey">
          <path d="M5 13c0-5 3-8 7-8s7 3 7 8-3 6-7 6-7-1-7-6z" />
          <circle cx="10" cy="12" r="1" fill="currentColor" />
        </svg>
      );
    case "aggressive":
      return (
        <svg {...SMALL} className="icon-prey">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2" />
        </svg>
      );
    case "fleeing":
      return (
        <svg {...SMALL} className="icon-prey">
          <path d="M4 12c3-5 9-5 13 0-4 5-10 5-13 0z" />
          <path d="M17 12l4-3v6z" />
        </svg>
      );
  }
}
