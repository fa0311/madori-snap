import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { entityIds, parseLayout } from "../src/layout.js";
import { viewBox } from "../src/view-box.js";

const minimal = (extra: string) => `{
  "name": "home",
  "rooms": [{ "id": "a", "name": "A", "polygon": [[0, 0], [1000, 0], [1000, 2000], [0, 2000]] }],
  "walls": { "kind": "outline", "thickness": 100 },
  ${extra}
}`;

describe("parseLayout", () => {
  it("同梱のサンプルを読める", async () => {
    const layout = parseLayout(await readFile("config/layout.example.jsonc", "utf8"));
    expect(layout.rooms.map((room) => room.id)).toEqual(["living", "bedroom", "bath", "entrance"]);
    expect(layout.devices.filter((device) => !device.place).map((device) => device.id)).toEqual(["weather"]);
  });

  it("コメントと末尾カンマを許し、省略した項目を既定値で埋める", () => {
    const layout = parseLayout(minimal(`// comment\n"devices": [],`));
    expect(layout).toMatchObject({ openings: [], fixtures: [], terraces: [] });
    expect(layout.rooms[0]?.showName).toBe(true);
  });

  it("エンティティは文字列でも、表示条件付きのオブジェクトでも書ける", () => {
    const layout = parseLayout(
      minimal(`"devices": [{ "id": "d", "name": "d", "icon": "mdi:printer-3d", "entities": [
        "sensor.status",
        { "entity": "sensor.progress", "showWhen": { "entity": "sensor.status", "states": ["running"] } }
      ] }]`),
    );
    expect(layout.devices[0]?.entities).toEqual([
      { entity: "sensor.status", label: undefined, showWhen: undefined },
      { entity: "sensor.progress", showWhen: { entity: "sensor.status", states: ["running"] } },
    ]);
    expect(entityIds(layout)).toEqual(["sensor.status", "sensor.progress", "sensor.status"]);
  });

  it("知らないキー、mdi にないアイコン、存在しない部屋を弾く", () => {
    const device = (fields: string) => minimal(`"devices": [{ "id": "d", "name": "d", "entities": ["light.a"], ${fields} }]`);
    expect(() => parseLayout(minimal(`"devices": [], "typo": 1`))).toThrow();
    expect(() => parseLayout(device(`"icon": "mdi:no-such-icon"`))).toThrow(/mdi にないアイコン/);
    expect(() => parseLayout(device(`"icon": "mdi:lightbulb", "place": { "room": "b", "pos": [1, 1] }`))).toThrow(/部屋 b がない/);
    expect(() => parseLayout("{ nope")).toThrow(/JSONC として読めない/);
  });
});

describe("viewBox", () => {
  it("部屋の外側に、壁厚と余白のぶんだけ広げる", () => {
    const layout = parseLayout(minimal(`"devices": []`));
    expect(viewBox(layout)).toEqual({ x: -450, y: -450, width: 1900, height: 2900 });
  });

  it("壁を多角形で与えたときは、壁とテラスまで含めて余白を付ける", () => {
    const layout = parseLayout(`{
      "name": "home",
      "rooms": [{ "id": "a", "name": "A", "polygon": [[0, 0], [1000, 0], [1000, 1000], [0, 1000]] }],
      "walls": { "kind": "polygons", "polygons": [{ "outer": [[-200, -200], [1200, -200], [1200, 1200], [-200, 1200]], "holes": [] }] },
      "terraces": [[[-200, 1200], [1200, 1200], [1200, 2000], [-200, 2000]]],
      "devices": []
    }`);
    expect(viewBox(layout)).toEqual({ x: -550, y: -550, width: 2100, height: 2900 });
  });
});
