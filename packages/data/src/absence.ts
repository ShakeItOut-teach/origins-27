import { z } from "zod/mini";
import { ORGANELLE_IDS, RESOURCE_IDS, TROOP_IDS } from "./ids";

const CountSchema = z.number();
const AmountsSchema = z.record(z.enum(RESOURCE_IDS), CountSchema);
const TallySchema = z.object({ home: CountSchema, away: CountSchema, lost: CountSchema });
const LaterCountSchema = z.exactOptional(CountSchema);

export const AbsenceReadSchema = z.object({
  elapsedMs: CountSchema,
  gained: AmountsSchema,
  constructionsDone: z.array(z.object({ organelle: z.enum(ORGANELLE_IDS), level: CountSchema })),
  tiersReached: z.array(CountSchema),
  expeditionsBack: CountSchema,
  attacksRepelled: CountSchema,
  attacksSuffered: CountSchema,
  troopsStarved: CountSchema,
  since: LaterCountSchema,
  lost: z.exactOptional(AmountsSchema),
  raidsWon: LaterCountSchema,
  raidsLost: LaterCountSchema,
  escortsFought: LaterCountSchema,
  lostOther: LaterCountSchema,
  troops: z.exactOptional(
    z.record(z.enum(TROOP_IDS), z._default(TallySchema, { home: 0, away: 0, lost: 0 })),
  ),
});
