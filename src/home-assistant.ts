import { z } from "zod";
import { EntityStateSchema } from "./entity-state.js";

export type HomeAssistantOptions = { url: string; token: string };

/** Home Assistant から全エンティティの状態を読む(GET のみ)。 */
export const fetchStates = async ({ url, token }: HomeAssistantOptions) => {
  const response = await fetch(`${url}/api/states`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Home Assistant が ${response.status} を返した`);
  const states = z.array(EntityStateSchema).parse(await response.json());
  return new Map(states.map((state) => [state.entity_id, state]));
};
