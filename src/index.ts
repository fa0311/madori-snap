import { readFile } from "node:fs/promises";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { createCached } from "./cached.js";
import { parseEnv } from "./env.js";
import { loadFonts } from "./fonts.js";
import { fetchStates } from "./home-assistant.js";
import { parseLayout } from "./layout.js";
import { mockStates } from "./mock-states.js";

const env = parseEnv(process.env);
const layout = parseLayout(await readFile(env.layoutPath, "utf8"));
const { source } = env;

const states = (() => {
  switch (source.kind) {
    case "mock": {
      const states = mockStates(layout.devices.flatMap((device) => device.entities));
      return async () => states;
    }
    case "home-assistant":
      return createCached(() => fetchStates(source), env.cacheSeconds * 1000);
  }
})();

const app = createApp({ layout, fonts: await loadFonts(), states, apiKey: env.apiKey, cacheSeconds: env.cacheSeconds });

serve({ fetch: app.fetch, port: env.port }, ({ port }) => {
  console.log(`ha-og: http://localhost:${port}/floorplan.png (layout: ${env.layoutPath}, source: ${source.kind})`);
});
