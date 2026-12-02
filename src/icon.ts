import * as mdi from "@mdi/js";

/** "mdi:ceiling-light" を @mdi/js の export 名 "mdiCeilingLight" に変える。 */
const exportName = (icon: string) =>
  `mdi${icon
    .replace(/^mdi:/, "")
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}`;

// @mdi/js は default export も持つので、名前で引ける path の表として型を付け直す
const paths = mdi as unknown as Record<string, string>;

export const isIcon = (icon: string) => exportName(icon) in paths;

/** アイコンの SVG path データ。レイアウトの icon は読み込み時に isIcon で検証済み。 */
export const iconPath = (icon: string) => {
  const path = paths[exportName(icon)];
  if (path === undefined) throw new Error(`mdi にないアイコン: ${icon}`);
  return path;
};
