import type { EntityState } from "./entity-state.js";
import type { Device } from "./layout.js";

export type Tone = "on" | "cool" | "heat" | "good" | "warn" | "bad";

/** バッジに並べる 1 つの値。tone があれば、その色で強調する */
export type Reading = { label: string | undefined; value: string; unit: string | undefined; tone: Tone | undefined };

/** 図の上に置く 1 つの表示。tone がなければ止まっているか、状態が取れない機器 */
export type Badge = { icon: string; tone: Tone | undefined; readings: Reading[] };

const trimNumber = (value: number, digits: number) => String(Number(value.toFixed(digits)));

// 同梱フォントにギリシャ文字の μ(U+03BC)がないので、単位では同じ見た目のマイクロ記号 µ(U+00B5)に置き換える
const reading = (value: string, unit?: string | null, tone?: Tone): Reading => ({
  label: undefined,
  value,
  unit: unit?.replaceAll("\u03bc", "\u00b5"),
  tone,
});

const climateMode = (mode: string) => {
  switch (mode) {
    case "cool":
      return { label: "冷房", tone: "cool" as const };
    case "heat":
      return { label: "暖房", tone: "heat" as const };
    case "dry":
      return { label: "除湿", tone: "cool" as const };
    case "fan_only":
      return { label: "送風", tone: "on" as const };
    default:
      return { label: "自動", tone: "on" as const };
  }
};

/** Home Assistant の天気の状態に対応する mdi のアイコン */
const weatherIcon = (condition: string) => {
  switch (condition) {
    case "partlycloudy":
      return "mdi:weather-partly-cloudy";
    case "clear-night":
      return "mdi:weather-night";
    case "exceptional":
      return "mdi:alert-circle-outline";
    default:
      return `mdi:weather-${condition}`;
  }
};

type Part = { icon?: string; tone?: Tone; readings: Reading[] };

/** エンティティ 1 つぶんの表示。状態が取れないものは何も出さない。 */
const toPart = (entity: string, state: EntityState | undefined): Part => {
  if (state === undefined || state.state === "unavailable" || state.state === "unknown") return { readings: [] };
  const { attributes } = state;
  const domain = entity.slice(0, entity.indexOf("."));

  if (domain === "sensor") {
    const value = Number(state.state);
    if (Number.isNaN(value)) return { readings: [reading(state.state)] };
    if (attributes.device_class === "carbon_dioxide") {
      const tone = value < 1000 ? undefined : value < 1500 ? "warn" : "bad";
      return { tone, readings: [reading(trimNumber(value, 0), attributes.unit_of_measurement, tone)] };
    }
    // 残り時間は、動いていない間は 0 のまま残るので出さない
    if (attributes.device_class === "duration" && value === 0) return { readings: [] };
    // 残り時間が 0 なら動いていないので出さない
    if (attributes.device_class === "duration" && value === 0) return { readings: [] };
    const digits = attributes.device_class === "temperature" || attributes.device_class === "duration" ? 1 : 0;
    return { readings: [reading(trimNumber(value, digits), attributes.unit_of_measurement)] };
  }
  if (domain === "binary_sensor") {
    if (attributes.device_class === "door") {
      return state.state === "on" ? { tone: "warn", readings: [reading("開", undefined, "warn")] } : { readings: [reading("閉")] };
    }
    if (state.state !== "on") return { readings: [] };
    // 異常を知らせるセンサー(給水が必要、など)は on のときだけ注意の色で出す
    return attributes.device_class === "problem" ? { tone: "warn", readings: [reading("!", undefined, "warn")] } : { tone: "on", readings: [] };
  }
  if (domain === "climate") {
    if (state.state === "off") return { readings: [] };
    const { label, tone } = climateMode(state.state);
    const target = attributes.temperature == null ? [] : [reading(trimNumber(attributes.temperature, 1), "°C")];
    return { tone, readings: [reading(label, undefined, tone), ...target] };
  }
  if (domain === "lock") {
    return state.state === "locked"
      ? { tone: "good", readings: [reading("施錠")] }
      : { icon: "mdi:lock-open-variant", tone: "bad", readings: [reading("解錠", undefined, "bad")] };
  }
  if (domain === "weather") {
    const temperature = attributes.temperature == null ? [] : [reading(trimNumber(attributes.temperature, 1), "°C")];
    return { icon: weatherIcon(state.state), readings: temperature };
  }
  return { tone: state.state === "on" ? "on" : undefined, readings: [] };
};

/** デバイスの表示。アイコンと色は先頭のエンティティで決め、値は全エンティティのものを並べる。 */
export const toBadge = (device: Device, states: ReadonlyMap<string, EntityState>): Badge => {
  const parts = device.entities.map(({ entity, label, showWhen }): Part => {
    const shown = showWhen === undefined || showWhen.states.includes(states.get(showWhen.entity)?.state ?? "");
    if (!shown) return { readings: [] };
    const part = toPart(entity, states.get(entity));
    if (label === undefined) return part;
    // binary_sensor は値を持たないので、名前そのものを値として出す
    const named = entity.startsWith("binary_sensor.") ? (r: Reading) => ({ ...r, value: label }) : (r: Reading) => ({ ...r, label });
    return { ...part, readings: part.readings.map(named) };
  });
  const primary = parts[0];
  return {
    icon: primary?.icon ?? device.icon,
    // 後ろのエンティティは、警告のときだけ全体の色を変える
    tone: parts.slice(1).find((part) => part.tone === "warn" || part.tone === "bad")?.tone ?? primary?.tone,
    readings: parts.flatMap((part) => part.readings),
  };
};
