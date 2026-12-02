import type { Layout, Point } from "./layout.js";
import type { Theme } from "./theme.js";
import { viewBox } from "./view-box.js";

const ring = (points: Point[]) => `M${points.map(([x, y]) => `${x},${y}`).join(" L")} Z`;

const rect = ([x0, y0, x1, y1]: [number, number, number, number], fill: string) =>
  `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${fill}"/>`;

/** 間取り図の下絵の SVG。litRooms は照明が点いている部屋の id で、床を明るく塗る。 */
export const backgroundSvg = (layout: Layout, theme: Theme, litRooms: ReadonlySet<string>) => {
  const box = viewBox(layout);
  const walls = (() => {
    switch (layout.walls.kind) {
      case "polygons": {
        const d = layout.walls.polygons.map((wall) => [wall.outer, ...wall.holes].map(ring).join(" ")).join(" ");
        return { under: [], over: [`<path d="${d}" fill="${theme.wall}" fill-rule="evenodd"/>`] };
      }
      case "outline": {
        // 輪郭を壁厚の 2 倍の線で描いておき、内側の半分は後から床で塗りつぶす
        const width = layout.walls.thickness * 2;
        return {
          under: layout.rooms.map((room) => `<path d="${ring(room.polygon)}" fill="none" stroke="${theme.wall}" stroke-width="${width}"/>`),
          over: [],
        };
      }
    }
  })();

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}">`,
    ...layout.terraces.map((terrace) => `<path d="${ring(terrace)}" fill="${theme.terrace}"/>`),
    ...walls.under,
    ...layout.rooms.map((room) => `<path d="${ring(room.polygon)}" fill="${litRooms.has(room.id) ? theme.floorLit : theme.floor}"/>`),
    ...layout.fixtures.map((fixture) => rect(fixture, theme.fixture)),
    ...walls.over,
    ...layout.openings.map((opening) => {
      switch (opening.kind) {
        case "door":
          return rect(opening.rect, theme.opening);
        case "window":
          return rect(opening.rect, theme.glass);
      }
    }),
    "</svg>",
  ].join("");
};
