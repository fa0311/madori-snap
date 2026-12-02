import type { Badge } from "./badge.js";
import { h } from "./element.js";
import { iconPath } from "./icon.js";
import type { Theme } from "./theme.js";

const icon = (name: string, size: number, color: string) =>
  h("svg", { width: size, height: size, viewBox: "0 0 24 24", style: { flexShrink: 0 } }, h("path", { d: iconPath(name), fill: color }));

/** バッジ 1 つ。値がなければ丸いアイコン、あればアイコンの横に値を並べる。u は文字とアイコンの基準の大きさ(px)。 */
export const badgeElement = (badge: Badge, theme: Theme, u: number) => {
  const height = Math.round(u * 1.8);
  const color = badge.tone ? theme.tones[badge.tone] : theme.idleIcon;
  const filled = badge.tone === "on" && badge.readings.length === 0; // 点いている照明やスイッチ
  return h(
    "div",
    {
      style: {
        display: "flex",
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        height,
        minWidth: height,
        padding: badge.readings.length === 0 ? 0 : `0 ${Math.round(u * 0.65)}px 0 ${Math.round(u * 0.45)}px`,
        borderRadius: height / 2,
        backgroundColor: filled ? color : badge.tone ? theme.surface : theme.idle,
        // 枠に色を付けるのは状態を知らせたいときだけ。動いているだけ(on)なら枠は地味なまま
        border: `${Math.max(1, Math.round(u * 0.07))}px solid ${badge.tone && badge.tone !== "on" ? color : theme.line}`,
      },
    },
    icon(badge.icon, Math.round(u * 1.05), filled ? theme.onIcon : color),
    ...badge.readings.flatMap((reading, index) => [
      index === 0
        ? undefined
        : h("div", { style: { display: "flex", width: 1, height: Math.round(u * 0.8), marginLeft: Math.round(u * 0.4), backgroundColor: theme.line } }),
      reading.label
        ? h("div", { style: { display: "flex", marginLeft: Math.round(u * (index === 0 ? 0.3 : 0.4)), marginTop: Math.round(u * 0.12), fontSize: Math.round(u * 0.58), color: theme.subtle } }, reading.label)
        : undefined,
      h(
        "div",
        {
          style: {
            display: "flex",
            marginLeft: Math.round(u * (reading.label ? 0.15 : index === 0 ? 0.3 : 0.4)),
            fontSize: Math.round(u * 0.88),
            fontWeight: 700,
            color: reading.tone ? theme.tones[reading.tone] : theme.text,
          },
        },
        reading.value,
      ),
      reading.unit
        ? h("div", { style: { display: "flex", marginLeft: Math.round(u * 0.1), marginTop: Math.round(u * 0.2), fontSize: Math.round(u * 0.54), color: theme.subtle } }, reading.unit)
        : undefined,
    ]),
  );
};
