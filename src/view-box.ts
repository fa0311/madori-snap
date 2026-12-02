import type { Layout } from "./layout.js";

const MARGIN = 350; // mm

/** 描画範囲。部屋・壁・テラスを囲み、外側に余白を付ける。 */
export const viewBox = (layout: Layout) => {
  const wallPoints = (() => {
    switch (layout.walls.kind) {
      case "polygons":
        return { points: layout.walls.polygons.flatMap((wall) => wall.outer), pad: MARGIN };
      case "outline":
        return { points: [], pad: MARGIN + layout.walls.thickness };
    }
  })();
  const points = [...layout.rooms.flatMap((room) => room.polygon), ...layout.terraces.flat(), ...wallPoints.points];
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs) - wallPoints.pad;
  const y = Math.min(...ys) - wallPoints.pad;
  return { x, y, width: Math.max(...xs) + wallPoints.pad - x, height: Math.max(...ys) + wallPoints.pad - y };
};
