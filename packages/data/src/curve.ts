/** Le schéma des courbes de `data`, partagé par `schema.ts` et les tables à part. */
import { z } from "zod";

const nonNegativeInt = z.number().int().nonnegative();

/** Une courbe : des points [abscisse, valeur] dont les abscisses montent strictement. */
export const CurveSchema = z
  .array(z.tuple([nonNegativeInt, nonNegativeInt]))
  .min(2)
  .refine(
    (points) =>
      points.every((point, index) => index === 0 || point[0] > (points[index - 1]?.[0] ?? -1)),
    {
      message: "les abscisses d'une courbe doivent monter",
    },
  );
