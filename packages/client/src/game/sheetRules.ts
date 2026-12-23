/**
 * Lire une feuille de style comme le navigateur la comprend, pour les essais qui n'ont pas de
 * navigateur (C-12) : la valeur d'une propriété, par son nom, dans la règle d'un sélecteur. Les
 * blancs, les commentaires et l'ordre des déclarations ne comptent pas.
 */

/** Un texte aux blancs ramenés à une espace. */
const plain = (text: string): string => text.replace(/\s+/g, " ").trim();

/**
 * La valeur de la propriété `name` dans la première règle dont le sélecteur est exactement
 * `selector` (aux blancs près) et qui la pose ; `null` si aucune ne la pose.
 */
export function declared(css: string, selector: string, name: string): string | null {
  const want = plain(selector);
  for (const chunk of css.replace(/\/\*[\s\S]*?\*\//g, "").split("}")) {
    const open = chunk.lastIndexOf("{");
    // Le sélecteur suit la dernière accolade ouverte avant lui (celle d'un @media, par exemple).
    const head = chunk.slice(0, open);
    if (open < 0 || plain(head.slice(head.lastIndexOf("{") + 1)) !== want) continue;
    for (const declaration of chunk.slice(open + 1).split(";")) {
      const colon = declaration.indexOf(":");
      if (colon > 0 && plain(declaration.slice(0, colon)) === name)
        return plain(declaration.slice(colon + 1));
    }
  }
  return null;
}

export function layerNumber(tokens: string, value: string): number {
  const token = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  if (token === undefined) return Number(value);
  const layer = declared(tokens, ":root", token);
  if (layer === null) throw new Error(`${token} n'est pas déclaré dans :root`);
  return Number(layer);
}

/**
 * Les valeurs d'une propriété qui en porte plusieurs (une forme abrégée comme `padding`, ou
 * `translate`), séparées par les blancs hors des parenthèses : `calc(1px + 2px) 0` en donne deux.
 */
export function spaced(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of value) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth === 0 && /\s/.test(char)) {
      if (current !== "") parts.push(current);
      current = "";
    } else current += char;
  }
  if (current !== "") parts.push(current);
  return parts;
}
