import satori from "satori";
import { backgroundSvg } from "./background-svg.js";
import { badgeElement } from "./badge-element.js";
import { toBadge } from "./badge.js";
import { h } from "./element.js";
import type { States } from "./entity-state.js";
import { FONT_FAMILY, type Fonts } from "./fonts.js";
import { iconPath } from "./icon.js";
import type { Layout } from "./layout.js";
import { themes, type ThemeName } from "./theme.js";
import { viewBox } from "./view-box.js";

export type FloorplanOptions = {
  width: number;
  theme: ThemeName;
  /** バッジの下にデバイス名を書く */
  labels: boolean;
  now: Date;
};

/** レイアウトと状態から、ヘッダー付きの間取り図の SVG を作る。 */
export const floorplanSvg = async (layout: Layout, states: States, fonts: Fonts, options: FloorplanOptions) => {
  const theme = themes[options.theme];
  const box = viewBox(layout);
  const scale = options.width / box.width;
  const u = Math.max(8, Math.round(options.width / 46)); // 文字とアイコンの基準の大きさ(px)
  const headerHeight = Math.round(u * 3.4);
  const planHeight = Math.round(box.height * scale);
  const toPx = ([x, y]: [number, number]) => ({ left: (x - box.x) * scale, top: (y - box.y) * scale });

  const devices = layout.devices.map((device) => ({ device, badge: toBadge(device, states) }));
  // 点いている照明(値を持たず on のもの)がある部屋は床を明るくする
  const litRooms = new Set(devices.flatMap(({ device, badge }) => (device.place && /light|lamp/.test(device.icon) && badge.tone === "on" ? [device.place.room] : [])));
  const background = `data:image/svg+xml;base64,${Buffer.from(backgroundSvg(layout, theme, litRooms)).toString("base64")}`;
  const format = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ja-JP", o).format(options.now);

  const header = h(
    "div",
    { style: { display: "flex", alignItems: "center", height: headerHeight, padding: `0 ${Math.round(u * 1.1)}px`, backgroundColor: theme.header, borderBottom: `1px solid ${theme.line}` } },
    h("svg", { width: Math.round(u * 1.4), height: Math.round(u * 1.4), viewBox: "0 0 24 24" }, h("path", { d: iconPath("mdi:home-variant"), fill: theme.subtle })),
    h("div", { style: { display: "flex", marginLeft: Math.round(u * 0.5), fontSize: Math.round(u * 1.05), fontWeight: 700, color: theme.text } }, layout.name),
    h(
      "div",
      { style: { display: "flex", flexGrow: 1, justifyContent: "flex-end", alignItems: "center", gap: Math.round(u * 0.5) } },
      ...devices.filter(({ device }) => !device.place).map(({ badge }) => badgeElement(badge, theme, Math.round(u * 0.85))),
    ),
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", alignItems: "flex-end", marginLeft: Math.round(u * 0.9) } },
      h("div", { style: { display: "flex", fontSize: Math.round(u * 1.2), fontWeight: 700, lineHeight: 1.15, color: theme.text } }, format({ hour: "2-digit", minute: "2-digit" })),
      h("div", { style: { display: "flex", fontSize: Math.round(u * 0.58), color: theme.subtle } }, format({ month: "numeric", day: "numeric", weekday: "short" })),
    ),
  );

  const roomNames = layout.rooms
    .filter((room) => room.showName)
    .map((room) => {
      const corner = toPx([Math.min(...room.polygon.map(([x]) => x)), Math.min(...room.polygon.map(([, y]) => y))]);
      return h(
        "div",
        { style: { display: "flex", position: "absolute", left: corner.left + u * 0.5, top: corner.top + u * 0.35, fontSize: Math.round(u * 0.66), fontWeight: 700, letterSpacing: 1, color: theme.roomName } },
        room.name,
      );
    });

  const badges = devices.flatMap(({ device, badge }) =>
    device.place
      ? [
          // 大きさ 0 の箱を置いて中身を中央にはみ出させ、pos をバッジの中心に合わせる
          h(
            "div",
            { style: { position: "absolute", ...toPx(device.place.pos), width: 0, height: 0, display: "flex", justifyContent: "center", alignItems: "center" } },
            h(
              "div",
              { style: { display: "flex", flexShrink: 0, flexDirection: "column", alignItems: "center" } },
              badgeElement(badge, theme, u),
              options.labels
                ? h("div", { style: { display: "flex", flexShrink: 0, marginTop: Math.round(u * 0.15), fontSize: Math.round(u * 0.58), color: theme.subtle, whiteSpace: "nowrap" } }, device.name)
                : undefined,
            ),
          ),
        ]
      : [],
  );

  const root = h(
    "div",
    { style: { display: "flex", flexDirection: "column", width: "100%", height: "100%", backgroundColor: theme.background, fontFamily: FONT_FAMILY, fontWeight: 500 } },
    header,
    h(
      "div",
      { style: { display: "flex", position: "relative", height: planHeight } },
      h("img", { src: background, width: options.width, height: planHeight, style: { position: "absolute", left: 0, top: 0 } }),
      ...roomNames,
      ...badges,
    ),
  );
  // satori の引数の型は React の要素。構造は同じなので型だけ合わせる
  return satori(root as Parameters<typeof satori>[0], { width: options.width, height: headerHeight + planHeight, fonts });
};
