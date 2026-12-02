import { z } from "zod";

/** Home Assistant の /api/states の 1 件。使う属性だけ型を付け、残りは読み捨てる。 */
export const EntityStateSchema = z.object({
  entity_id: z.string(),
  state: z.string(),
  attributes: z.object({
    unit_of_measurement: z.string().nullish(),
    device_class: z.string().nullish(),
    /** climate の設定温度 */
    temperature: z.number().nullish(),
  }),
});

export type EntityState = z.infer<typeof EntityStateSchema>;
export type States = ReadonlyMap<string, EntityState>;
