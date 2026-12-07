/** Les courbes de `data` : des points [abscisse, valeur], la ligne droite entre deux points. */

/** La valeur d'une courbe en un point : la ligne droite entre ses deux voisins. */
export function along(points: readonly (readonly [number, number])[], x: number): number {
  const first = points[0];
  if (first === undefined) return 0;
  if (x <= first[0]) return first[1];
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    const previous = points[index - 1];
    if (point === undefined || previous === undefined) continue;
    if (x <= point[0]) {
      return (
        previous[1] + ((point[1] - previous[1]) * (x - previous[0])) / (point[0] - previous[0])
      );
    }
  }
  return points[points.length - 1]?.[1] ?? 0;
}
