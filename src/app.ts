import { zValidator } from "@hono/zod-validator";
import { Resvg } from "@resvg/resvg-js";
import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { z } from "zod";
import { toBadge } from "./badge.js";
import type { States } from "./entity-state.js";
import { floorplanSvg } from "./floorplan-svg.js";
import type { Fonts } from "./fonts.js";
import type { Layout } from "./layout.js";

const RenderQuerySchema = z.object({
  width: z.coerce.number().int().min(240).max(2400).default(800),
  theme: z.enum(["dark", "light"]).default("dark"),
  labels: z
    .enum(["0", "1"])
    .default("1")
    .transform((value) => value === "1"),
});

export type AppOptions = {
  layout: Layout;
  fonts: Fonts;
  states: () => Promise<States>;
  /** 設定すると、Authorization: Bearer か ?key= を要求する */
  apiKey: string | undefined;
  cacheSeconds: number;
};

export const createApp = ({ layout, fonts, states, apiKey, cacheSeconds }: AppOptions) => {
  const app = new Hono();
  const cacheControl = `private, max-age=${cacheSeconds}`;
  const render = async (query: z.infer<typeof RenderQuerySchema>) => floorplanSvg(layout, await states(), fonts, { ...query, now: new Date() });

  app.get("/healthz", (c) => c.text("ok"));

  if (apiKey) {
    app.use("*", async (c, next) => (c.req.query("key") === apiKey ? next() : bearerAuth({ token: apiKey })(c, next)));
  }

  app.get("/floorplan.svg", zValidator("query", RenderQuerySchema), async (c) =>
    c.body(await render(c.req.valid("query")), 200, { "Content-Type": "image/svg+xml", "Cache-Control": cacheControl }),
  );

  app.get("/floorplan.png", zValidator("query", RenderQuerySchema), async (c) => {
    const png = new Resvg(await render(c.req.valid("query"))).render().asPng();
    return c.body(new Uint8Array(png), 200, { "Content-Type": "image/png", "Cache-Control": cacheControl });
  });

  app.get("/api/states", async (c) => {
    const current = await states();
    return c.json(
      layout.devices.map((device) => ({
        id: device.id,
        name: device.name,
        room: device.place?.room ?? null,
        badge: toBadge(device, current),
        entities: device.entities.map(({ entity }) => {
          const state = current.get(entity);
          return { entity, state: state?.state ?? null, unit: state?.attributes.unit_of_measurement ?? null };
        }),
      })),
    );
  });

  return app;
};
