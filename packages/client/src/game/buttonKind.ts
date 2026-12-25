/**
 * Les cinq sortes de bouton de la charte (G-10) et la classe de chacune : la seule table. Un
 * bouton écrit sa sorte une fois ; sa classe de style et son attribut `data-kind`, lu par les
 * essais (F-22), en découlent tous deux et ne peuvent pas se contredire.
 */
export type ButtonKind = "main" | "quiet" | "danger" | "icon" | "link";

/** La classe de chaque sorte, telle que G-10 la nomme. */
export const KIND_CLASS = {
  main: "button",
  quiet: "button-quiet",
  danger: "button-danger",
  icon: "glyph-button",
  link: "link-button",
} as const satisfies Readonly<Record<ButtonKind, string>>;

export function plainButton(kind: "icon" | "link"): {
  readonly className: string;
  readonly "data-kind": ButtonKind;
} {
  return { className: KIND_CLASS[kind], "data-kind": kind };
}

/** Les deux tailles d'un bouton de texte (G-11). */
export type ButtonSize = "normal" | "small";

/**
 * Les attributs d'un bouton de texte en pilule (principal, discret ou danger) : la pilule, sa
 * taille, la classe de sa sorte, et la sorte elle-même pour les essais.
 */
export function pillButton(
  kind: "main" | "quiet" | "danger",
  size: ButtonSize = "normal",
): { readonly className: string; readonly "data-kind": ButtonKind } {
  const classes = new Set<string>([
    "button",
    size === "small" ? "button-small" : "",
    KIND_CLASS[kind],
  ]);
  classes.delete("");
  return { className: [...classes].join(" "), "data-kind": kind };
}
