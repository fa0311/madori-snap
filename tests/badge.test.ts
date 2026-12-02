import { describe, expect, it } from "vitest";
import { toBadge } from "../src/badge.js";
import type { EntityState } from "../src/entity-state.js";

type Given = [entity: string, state: string, attributes?: EntityState["attributes"]];

const statesOf = (given: Given[]) => new Map(given.map(([entity, state, attributes = {}]) => [entity, { entity_id: entity, state, attributes }]));

const badge = (icon: string, ...given: Given[]) =>
  toBadge({ id: "d", name: "d", icon, entities: given.map(([entity]) => ({ entity, label: undefined, showWhen: undefined })) }, statesOf(given));

const plain = (value: string, unit?: string) => ({ label: undefined, value, unit, tone: undefined });

describe("toBadge", () => {
  it("照明やスイッチは on のときだけ色が付き、値は出さない", () => {
    expect(badge("mdi:ceiling-light", ["light.a", "on"])).toEqual({ icon: "mdi:ceiling-light", tone: "on", readings: [] });
    expect(badge("mdi:ceiling-light", ["light.a", "off"])).toEqual({ icon: "mdi:ceiling-light", tone: undefined, readings: [] });
    expect(badge("mdi:speaker", ["switch.a", "unknown"])).toEqual({ icon: "mdi:speaker", tone: undefined, readings: [] });
  });

  it("状態が届いていないエンティティは何も出さない", () => {
    const entities = ["fan.a", "sensor.pm25"].map((entity) => ({ entity, label: undefined, showWhen: undefined }));
    expect(toBadge({ id: "d", name: "d", icon: "mdi:fan", entities }, new Map())).toEqual({ icon: "mdi:fan", tone: undefined, readings: [] });
  });

  it("複数のセンサーの値を順に並べ、温度は小数 1 桁、ほかは整数に丸める", () => {
    const meter = badge(
      "mdi:thermometer",
      ["sensor.t", "22.74", { device_class: "temperature", unit_of_measurement: "°C" }],
      ["sensor.h", "57.6", { device_class: "humidity", unit_of_measurement: "%" }],
      ["sensor.c", "980", { device_class: "carbon_dioxide", unit_of_measurement: "ppm" }],
    );
    expect(meter).toEqual({ icon: "mdi:thermometer", tone: undefined, readings: [plain("22.7", "°C"), plain("58", "%"), plain("980", "ppm")] });
  });

  it("CO2 は 1000 ppm から注意、1500 ppm から警告にし、先頭でなくてもバッジの色を変える", () => {
    const at = (ppm: string) =>
      badge("mdi:thermometer", ["sensor.t", "20", { device_class: "temperature" }], ["sensor.c", ppm, { device_class: "carbon_dioxide", unit_of_measurement: "ppm" }]);
    expect(at("999").tone).toBeUndefined();
    expect(at("1000")).toMatchObject({ tone: "warn", readings: [plain("20"), { value: "1000", tone: "warn" }] });
    expect(at("1500")).toMatchObject({ tone: "bad", readings: [plain("20"), { value: "1500", tone: "bad" }] });
  });

  it("数値でないセンサーは状態をそのまま出し、unavailable は省く", () => {
    expect(badge("mdi:printer-3d", ["sensor.status", "finish"], ["sensor.progress", "unavailable"]).readings).toEqual([plain("finish")]);
  });

  it("単位のギリシャ文字 μ をマイクロ記号 µ に置き換える", () => {
    expect(badge("mdi:air-purifier", ["sensor.pm", "1", { unit_of_measurement: "\u03bcg/m³" }]).readings).toEqual([plain("1", "\u00b5g/m³")]);
  });

  it("残り時間は 0 のとき出さない", () => {
    const remaining = (hours: string) => badge("mdi:printer-3d", ["sensor.remaining", hours, { device_class: "duration", unit_of_measurement: "h" }]).readings;
    expect(remaining("0.0")).toEqual([]);
    expect(remaining("1.25")).toEqual([plain("1.3", "h")]);
  });

  it("単位のギリシャ文字 μ をマイクロ記号 µ に置き換える", () => {
    expect(badge("mdi:air-purifier", ["sensor.pm", "1", { unit_of_measurement: "\u03bcg/m³" }]).readings).toEqual([plain("1", "\u00b5g/m³")]);
  });

  it("残り時間は 0 のとき出さない", () => {
    const remaining = (value: string) => badge("mdi:washing-machine", ["sensor.r", value, { device_class: "duration", unit_of_measurement: "h" }]).readings;
    expect(remaining("0.0")).toEqual([]);
    expect(remaining("1.25")).toEqual([plain("1.3", "h")]);
  });

  it("showWhen の条件に合うときだけ、そのエンティティの値を出す", () => {
    const printer = (status: string) =>
      toBadge(
        {
          id: "d",
          name: "d",
          icon: "mdi:printer-3d",
          entities: [
            { entity: "sensor.status", label: undefined, showWhen: undefined },
            { entity: "sensor.progress", label: undefined, showWhen: { entity: "sensor.status", states: ["running", "pause"] } },
          ],
        },
        statesOf([["sensor.status", status], ["sensor.progress", "42", { unit_of_measurement: "%" }]]),
      ).readings;
    expect(printer("running")).toEqual([plain("running"), plain("42", "%")]);
    expect(printer("finish")).toEqual([plain("finish")]);
  });

  it("label はセンサーの値に添え、異常を知らせる binary_sensor は on のときだけ label を注意の色で出す", () => {
    const purifier = (tank: string) =>
      toBadge(
        {
          id: "d",
          name: "d",
          icon: "mdi:air-purifier",
          entities: [
            { entity: "fan.a", label: undefined, showWhen: undefined },
            { entity: "sensor.level", label: "汚れ", showWhen: undefined },
            { entity: "binary_sensor.tank", label: "給水", showWhen: undefined },
          ],
        },
        statesOf([["fan.a", "on"], ["sensor.level", "1"], ["binary_sensor.tank", tank, { device_class: "problem" }]]),
      );
    expect(purifier("off")).toEqual({ icon: "mdi:air-purifier", tone: "on", readings: [{ ...plain("1"), label: "汚れ" }] });
    expect(purifier("on")).toEqual({ icon: "mdi:air-purifier", tone: "warn", readings: [{ ...plain("1"), label: "汚れ" }, { ...plain("給水"), tone: "warn" }] });
  });

  it("エアコンは運転モードと設定温度を出し、止まっていれば何も出さない", () => {
    expect(badge("mdi:air-conditioner", ["climate.a", "cool", { temperature: 26 }])).toEqual({
      icon: "mdi:air-conditioner",
      tone: "cool",
      readings: [{ ...plain("冷房"), tone: "cool" }, plain("26", "°C")],
    });
    expect(badge("mdi:air-conditioner", ["climate.a", "heat", { temperature: 21.5 }])).toMatchObject({ tone: "heat", readings: [{ value: "暖房" }, { value: "21.5" }] });
    expect(badge("mdi:air-conditioner", ["climate.a", "fan_only", { temperature: null }]).readings).toEqual([{ ...plain("送風"), tone: "on" }]);
    expect(badge("mdi:air-conditioner", ["climate.a", "off", { temperature: 26 }])).toEqual({ icon: "mdi:air-conditioner", tone: undefined, readings: [] });
  });

  it("鍵は解錠でアイコンを変え、ドアが開いていれば施錠中でも注意の色にする", () => {
    const door = (lock: string, sensor: string) => badge("mdi:lock", ["lock.a", lock], ["binary_sensor.a", sensor, { device_class: "door" }]);
    expect(door("locked", "off")).toEqual({ icon: "mdi:lock", tone: "good", readings: [plain("施錠"), plain("閉")] });
    expect(door("locked", "on")).toMatchObject({ tone: "warn", readings: [plain("施錠"), { value: "開", tone: "warn" }] });
    expect(door("unlocked", "off")).toMatchObject({ icon: "mdi:lock-open-variant", tone: "bad", readings: [{ value: "解錠", tone: "bad" }, plain("閉")] });
  });

  it("天気は状態に合うアイコンと気温を出す", () => {
    expect(badge("mdi:weather-cloudy", ["weather.home", "partlycloudy", { temperature: 12.5 }])).toEqual({ icon: "mdi:weather-partly-cloudy", tone: undefined, readings: [plain("12.5", "°C")] });
    expect(badge("mdi:weather-cloudy", ["weather.home", "fog", { temperature: 8 }]).icon).toBe("mdi:weather-fog");
  });
});
