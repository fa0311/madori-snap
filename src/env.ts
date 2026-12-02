import { z } from "zod";

const EnvSchema = z
  .object({
    HA_MOCK: z.enum(["0", "1"]).default("0"),
    HA_URL: z.url().optional(),
    HA_TOKEN: z.string().min(1).optional(),
    LAYOUT_PATH: z.string().default("config/layout.jsonc"),
    PORT: z.coerce.number().int().positive().default(8787),
    CACHE_SECONDS: z.coerce.number().nonnegative().default(10),
    API_KEY: z.string().min(1).optional(),
  })
  .transform((env, ctx) => {
    const base = { layoutPath: env.LAYOUT_PATH, port: env.PORT, cacheSeconds: env.CACHE_SECONDS, apiKey: env.API_KEY };
    if (env.HA_MOCK === "1") return { ...base, source: { kind: "mock" as const } };
    if (!env.HA_URL || !env.HA_TOKEN) {
      ctx.addIssue({ code: "custom", message: "HA_URL と HA_TOKEN を設定するか、HA_MOCK=1 にしてください" });
      return z.NEVER;
    }
    return { ...base, source: { kind: "home-assistant" as const, url: env.HA_URL.replace(/\/+$/, ""), token: env.HA_TOKEN } };
  });

export type Env = z.infer<typeof EnvSchema>;

export const parseEnv = (env: unknown) => EnvSchema.parse(env);
