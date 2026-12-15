/**
 * Les pictogrammes des chiffres d'une cellule fille (demande du propriétaire, 15/12/2026 : « sans
 * texte, que du visuel ») : l'attaque, une pointe ; la défense, une membrane en écu ; ce qu'elle
 * porte, une vacuole pleine de grains ; le temps de naître, un sablier. À l'encre, à plat, comme
 * les ressources. Le mot n'est jamais perdu : le bouton ou le chiffre qui les porte le dit à voix
 * haute, et l'aide « ? » du Centrosome les explique.
 */
const SIZE = { width: 16, height: 16, viewBox: "0 0 24 24", "aria-hidden": true };

export function AttackIcon() {
  return (
    <svg {...SIZE} className="icon-stat">
      <path d="M21.5 2.5L12 5.5l6.5 6.5z" fill="currentColor" />
      <path
        d="M15 9L4 20M3 15.5l5.5 5.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DefenseIcon() {
  return (
    <svg {...SIZE} className="icon-stat">
      <path
        d="M12 2l8.5 3.2v6.3c0 5.3-3.6 9-8.5 10.5C7.1 20.5 3.5 16.8 3.5 11.5V5.2z"
        fill="currentColor"
      />
      <path d="M12 5.5l5.5 2v4c0 3.4-2.2 5.9-5.5 7.1z" fill="var(--paper)" opacity="0.55" />
    </svg>
  );
}

export function CarryIcon() {
  return (
    <svg {...SIZE} className="icon-stat">
      <circle cx="12" cy="13" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="9" cy="11" r="2" fill="currentColor" />
      <circle cx="14.5" cy="10.5" r="2" fill="currentColor" />
      <circle cx="11.5" cy="16" r="2" fill="currentColor" />
      <path d="M9 3.5h6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function BirthTimeIcon() {
  return (
    <svg {...SIZE} className="icon-stat">
      <path
        d="M6 2.5h12M6 21.5h12M7.5 2.5c0 5 9 6 9 9.5s-9 4.5-9 9.5M16.5 2.5c0 5-9 6-9 9.5s9 4.5 9 9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Le cadenas d'une cellule fille encore fermée : l'état se voit à la forme (charte, § 3). */
export function LockIcon() {
  return (
    <svg {...SIZE} className="icon-stat icon-lock">
      <path
        d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <rect x="4.5" y="10" width="15" height="11" rx="1.6" fill="currentColor" />
    </svg>
  );
}
