import { parse, printParseErrorCode, type ParseError } from "jsonc-parser";
import { z } from "zod";
import { isIcon } from "./icon.js";

const PointSchema = z.tuple([z.number(), z.number()]);
const PolygonSchema = z.array(PointSchema).min(3);
/** [x0, y0, x1, y1] */
const RectSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);

const EntityIdSchema = z.string().regex(/^[a-z_]+\.[a-z0-9_]+$/);

/** デバイスに並べるエンティティ。文字列だけならいつも表示する */
const EntrySchema = z.union([
  EntityIdSchema.transform((entity) => ({ entity, label: undefined, showWhen: undefined })),
  z.strictObject({
    entity: EntityIdSchema,
    /** 値の前に小さく添える名前。binary_sensor は on のときにこの名前だけを出す */
    label: z.string().optional(),
    /** 別のエンティティの状態が states のどれかのときだけ表示する(印刷中だけ進捗を出す、など) */
    showWhen: z.strictObject({ entity: EntityIdSchema, states: z.array(z.string()).min(1) }).optional(),
  }),
]);

/** 平面図の定義。座標は mm、x は右、y は下。 */
const LayoutSchema = z
  .strictObject({
    name: z.string(),
    rooms: z
      .array(
        z.strictObject({
          id: z.string(),
          name: z.string(),
          polygon: PolygonSchema,
          /** 部屋名を図に書くか */
          showName: z.boolean().default(true),
        }),
      )
      .min(1),
    walls: z.discriminatedUnion("kind", [
      /** 壁の形を多角形で与える */
      z.strictObject({ kind: z.literal("polygons"), polygons: z.array(z.strictObject({ outer: PolygonSchema, holes: z.array(PolygonSchema) })) }),
      /** 部屋の輪郭を外側へ thickness だけ太らせて壁にする */
      z.strictObject({ kind: z.literal("outline"), thickness: z.number().positive() }),
    ]),
    openings: z.array(z.strictObject({ kind: z.enum(["door", "window"]), rect: RectSchema })).default([]),
    fixtures: z.array(RectSchema).default([]),
    terraces: z.array(PolygonSchema).default([]),
    devices: z.array(
      z.strictObject({
        id: z.string(),
        name: z.string(),
        /** 表示する Home Assistant のエンティティ。アイコンと色は先頭のもので決まり、値は全部が並ぶ */
        entities: z.array(EntrySchema).min(1),
        icon: z.string().refine(isIcon, "mdi にないアイコン"),
        /** 図の上の位置と、その部屋。省略するとヘッダーに並ぶ */
        place: z.strictObject({ room: z.string(), pos: PointSchema }).optional(),
      }),
    ),
  })
  .superRefine((layout, ctx) => {
    const rooms = new Set(layout.rooms.map((room) => room.id));
    layout.devices.forEach((device, index) => {
      if (device.place && !rooms.has(device.place.room)) {
        ctx.addIssue({ code: "custom", path: ["devices", index, "place", "room"], message: `部屋 ${device.place.room} がない` });
      }
    });
  });

export type Layout = z.infer<typeof LayoutSchema>;
export type Device = Layout["devices"][number];

/** レイアウトが参照する全エンティティ(showWhen の条件に使うものも含む)。 */
export const entityIds = (layout: Layout) =>
  layout.devices.flatMap((device) => device.entities.flatMap(({ entity, showWhen }) => (showWhen ? [entity, showWhen.entity] : [entity])));
export type Point = z.infer<typeof PointSchema>;

/** JSONC の文字列をレイアウトとして読む。 */
export const parseLayout = (text: string) => {
  const errors: ParseError[] = [];
  const json: unknown = parse(text, errors, { allowTrailingComma: true });
  const first = errors[0];
  if (first) throw new Error(`JSONC として読めない: ${printParseErrorCode(first.error)} (offset ${first.offset})`);
  return LayoutSchema.parse(json);
};
