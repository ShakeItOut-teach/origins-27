/**
 * La barre du navigateur au-dessus du jeu (la balise `theme-color`). Elle a la couleur de
 * l'en-tête, `--bar` : `index.html` la porte, `theme/browserBar.test.ts` le vérifie. Un écran qui
 * n'a pas l'en-tête en haut (l'arrivée, dans l'eau de chaque zone) la peint de sa couleur le temps
 * qu'il est affiché, puis rend la précédente. La couleur est toujours celle d'un jeton de
 * `theme/tokens.css`, lue dans la page : aucune couleur n'est écrite ici (G-59).
 */
import { useEffect } from "react";
import { tokenValue } from "./tokens";
import type { ColorToken } from "./tokens";

/** Ce que la barre lit de la page : la balise, et la valeur d'un jeton. */
export interface BarPage {
  readonly meta: { content: string } | null;
  readonly token: (name: string) => string;
}

/**
 * Peint la barre de la couleur d'un jeton, et rend de quoi remettre celle d'avant. Sans balise,
 * ou si le jeton n'a pas de valeur, rien ne change.
 */
export function paintBar(page: BarPage, token: ColorToken): () => void {
  const meta = page.meta;
  const color = page.token(token).trim();
  if (meta === null || color === "") return () => undefined;
  const before = meta.content;
  meta.content = color;
  return () => {
    meta.content = before;
  };
}

/** Ce que fait `useBrowserBar` à chaque jeton : peindre, et rendre de quoi défaire ; rien pour `null`. */
export function barEffect(token: ColorToken | null, page: () => BarPage): (() => void) | undefined {
  return token === null ? undefined : paintBar(page(), token);
}

/** La vraie page : la balise `theme-color` de `index.html`, les jetons de la racine. */
function livePage(): BarPage {
  return {
    meta: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'),
    token: tokenValue,
  };
}

/**
 * Tant que le composant est là, la barre a la couleur du jeton ; `null` la laisse telle quelle.
 * Au démontage, ou quand le jeton change, la couleur d'avant revient.
 */
export function useBrowserBar(token: ColorToken | null, page: () => BarPage = livePage): void {
  useEffect(() => barEffect(token, page), [token, page]);
}
