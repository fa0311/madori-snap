import type { EntityState } from "./entity-state.js";

const mockState = (entity: string, index: number): Pick<EntityState, "state" | "attributes"> => {
  const odd = index % 2 === 1;
  const domain = entity.split(".")[0];
  if (domain === "sensor") {
    if (/co2|carbon/.test(entity)) return { state: odd ? "1240" : "680", attributes: { device_class: "carbon_dioxide", unit_of_measurement: "ppm" } };
    if (/humid/.test(entity)) return { state: "54", attributes: { device_class: "humidity", unit_of_measurement: "%" } };
    return { state: "22.4", attributes: { device_class: "temperature", unit_of_measurement: "°C" } };
  }
  if (domain === "weather") return { state: "partlycloudy", attributes: { temperature: 12.5 } };
  if (domain === "binary_sensor") return { state: "off", attributes: { device_class: "door" } };
  if (domain === "climate") return { state: odd ? "off" : "cool", attributes: { temperature: 26 } };
  if (domain === "lock") return { state: "locked", attributes: {} };
  return { state: odd ? "off" : "on", attributes: {} };
};

/** Home Assistant なしで試すための、エンティティ名から決まる固定の状態。 */
export const mockStates = (entities: string[]) =>
  new Map(entities.map((entity, index) => [entity, { entity_id: entity, ...mockState(entity, index) }]));
