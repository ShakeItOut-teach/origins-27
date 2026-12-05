import type { Tab } from "../game/tabs";

/**
 * Les pictogrammes des onglets (ADR 0062). Chacun dit **le rôle** de l'onglet, pas son nom :
 * la cellule et son noyau, la rose des vents pour la carte, l'arbre qui se ramifie pour
 * évoluer, le champignon-coffre des quêtes, le rond (vous) face au losange (l'ennemi, charte
 * § 3) pour les rivaux, le podium du classement, la bannière de l'alliance. Un trait à l'encre,
 * dans la couleur du texte qui l'entoure. Gravés (ADR 0064) : quelques hachures fines posent
 * l'ombre en bas à droite, la lumière venant d'en haut à gauche, comme sur les planches.
 */
export function TabIcon({ id }: { readonly id: Tab }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const full = { fill: "currentColor", stroke: "none" };
  // Les hachures de l'ombre : un trait plus fin, un peu plus pâle.
  const hatch = { strokeWidth: 0.8, opacity: 0.8 };
  switch (id) {
    case "cell":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="12" rx="9.5" ry="8" />
          <circle cx="12" cy="12" r="3.2" />
          <circle cx="7" cy="9" r="0.9" {...full} />
          <circle cx="17" cy="15" r="0.9" {...full} />
          <path d="M10.8 19.2l2.6-2.2M13 18.7l5-4.3M15.2 18l3.6-3.2" {...hatch} />
        </svg>
      );
    case "map":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 4.5l2 7.5-2 7.5-2-7.5z" />
          <path d="M12 4.5l2 7.5h-4z" {...full} />
          <path d="M3.5 12h2.5M18 12h2.5" />
        </svg>
      );
    case "evolve":
      return (
        <svg {...common}>
          <path d="M12 21v-8M12 13L7 8M12 13l5-5M7 8V4.5M17 8V4.5M7 8L4 6" />
          <circle cx="12" cy="13" r="1.5" {...full} />
          <circle cx="7" cy="4" r="1.5" />
          <circle cx="17" cy="4" r="1.5" />
          <circle cx="3.5" cy="5.5" r="1.2" />
        </svg>
      );
    case "quests":
      return (
        <svg {...common}>
          <path d="M3 12c0-5 4-8 9-8s9 3 9 8z" />
          <path d="M9 12v6c0 1.5 1.3 2.5 3 2.5s3-1 3-2.5v-6" />
          <circle cx="8" cy="8.6" r="1.1" {...full} />
          <circle cx="13.6" cy="6.8" r="1.1" {...full} />
          <circle cx="17" cy="9.8" r="0.9" {...full} />
          <path d="M15.4 11.6l2.6-2.9M17.8 11.6l2-2.2" {...hatch} />
        </svg>
      );
    case "rivals":
      return (
        <svg {...common}>
          <circle cx="7" cy="12" r="4.5" />
          <path d="M17 6.5l5 5.5-5 5.5-5-5.5z" />
          <path d="M15.2 14l3.6-4M16.6 15.3l2.6-2.9" {...hatch} />
        </svg>
      );
    case "ranking":
      return (
        <svg {...common}>
          <path d="M2 21h20M9 21V10h6v11M3 21v-7h6M15 21v-9h6v9" />
          <path d="M4.4 20.4l3.6-3.6M16.4 20.4l3.8-3.8M17.6 15.2l2.6-2.6" {...hatch} />
          <path d="M12 3l1 2.1 2.3.3-1.7 1.6.4 2.3L12 8.2l-2 1.1.4-2.3-1.7-1.6 2.3-.3z" {...full} />
        </svg>
      );
    case "alliance":
      return (
        <svg {...common}>
          <path d="M5.5 22V2.5" />
          <path d="M5.5 4h13l-3 4 3 4h-13" />
          <path d="M8.5 6.5h5l-1.5 1.5 1.5 1.5h-5z" {...full} />
        </svg>
      );
  }
}
