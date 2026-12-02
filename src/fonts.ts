import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

/** 英数字用と日本語用を別の名前で登録し、この順に探させる */
export const FONT_FAMILY = "Noto Latin, Noto JP";

/** 同梱の Noto Sans JP(@fontsource)を読む。外部と通信せずに日本語を描ける。 */
export const loadFonts = async () => {
  const file = (subset: string, weight: number) =>
    readFile(require.resolve(`@fontsource/noto-sans-jp/files/noto-sans-jp-${subset}-${weight}-normal.woff`));
  return Promise.all(
    ([500, 700] as const).flatMap((weight) => [
      file("latin", weight).then((data) => ({ name: "Noto Latin", data, weight, style: "normal" as const })),
      file("japanese", weight).then((data) => ({ name: "Noto JP", data, weight, style: "normal" as const })),
    ]),
  );
};

export type Fonts = Awaited<ReturnType<typeof loadFonts>>;
