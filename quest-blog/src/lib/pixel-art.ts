// Pixel covers in the planet's palette, drawn from code. Each is a grid of
// colors turned into one SVG path per color, so a cover costs a few KB at most.

export type PixelArt = { width: number; height: number; paths: [string, string][] };

type Point = [number, number];

function paint(
  width: number,
  height: number,
  color: (x: number, y: number) => string,
): PixelArt {
  const paths = new Map<string, string>();
  for (let y = 0; y < height; y++) {
    let start = 0;
    for (let x = 1; x <= width; x++) {
      const run = color(start, y);
      if (x < width && color(x, y) === run) continue;
      const length = x - start;
      paths.set(
        run,
        `${paths.get(run) ?? ""}M${start} ${y}h${length}v1h-${length}z`,
      );
      start = x;
    }
  }
  return { width, height, paths: [...paths] };
}

const at = (x: number, y: number) => `${x},${y}`;

function line([x1, y1]: Point, [x2, y2]: Point): string[] {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  return Array.from({ length: steps + 1 }, (_, i) =>
    at(
      Math.round(x1 + ((x2 - x1) * i) / steps),
      Math.round(y1 + ((y2 - y1) * i) / steps),
    ),
  );
}

const depths = ["#bbdf8c", "#70b894", "#3f7f86", "#3c597d", "#2f456a", "#273956"];
const pick = (value: number, limits: number[]) => {
  const index = limits.findIndex((limit) => value < limit);
  return depths[index === -1 ? depths.length - 1 : index];
};

/** Gradient descent: a path zigzags down a loss surface to its minimum. */
function descent(): PixelArt {
  const steps: Point[] = [[3, 2], [10, 11], [13, 5], [17, 10], [19, 8]];
  const stops = new Set(steps.map(([x, y]) => at(x, y)));
  const path = new Set(
    steps.slice(1).flatMap((point, index) => line(steps[index], point)),
  );
  return paint(30, 19, (x, y) => {
    if (x === 19 && y === 8) return "#ffffff";
    if (stops.has(at(x, y))) return "#ffd58a";
    if (path.has(at(x, y))) return "#c99f5c";
    const u = (x - 19) * 0.9 + (y - 8) * 0.5;
    const v = (y - 8) * 1.5 - (x - 19) * 0.25;
    return pick(Math.sqrt(u * u + v * v * 0.9), [2.6, 5.4, 8.8, 12.6, 17]);
  });
}

function seedOf(text: string) {
  let hash = 7;
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) % 9973;
  return hash;
}

/** Any other post: terrain seeded by its slug, so each one looks different. */
function terrain(slug: string): PixelArt {
  const seed = seedOf(slug);
  const a = 0.22 + (seed % 7) * 0.03;
  const b = 0.3 + (seed % 5) * 0.05;
  return paint(30, 19, (x, y) => {
    const height =
      Math.sin(x * a + y * 0.3 + seed) + Math.cos(y * b - x * 0.17 + seed * 2);
    return pick(1 - height / 2, [0.25, 0.55, 0.85, 1.2, 1.6]);
  });
}

export const postCover = (slug: string) =>
  slug === "gd-vs-ols" ? descent() : terrain(slug);

/** Rally: a court from above, with a shot crossing the net. */
export const courtArt = paint(52, 29, (x, y) => {
  const flight = ["14,20", "17,17", "20,14", "23,11", "26,9", "29,8", "32,8", "35,9"];
  if ((x === 37 || x === 38) && (y === 10 || y === 11)) return "#e6f35a";
  if (flight.includes(at(x, y))) return "#a9b957";
  if (x < 6 || x > 45 || y < 4 || y > 24) return "#254a3b";
  if (x === 25 || x === 26) return y % 2 ? "#dfe9dd" : "#9fb5a5";
  const isLine =
    [4, 7, 21, 24].includes(y) ||
    x === 6 ||
    x === 45 ||
    ((x === 15 || x === 36) && y > 7 && y < 21) ||
    (y === 14 && x > 15 && x < 36);
  return isLine ? "#eef4ea" : "#3f7f5f";
});

/** LLM-Wiki: notes around a map of content, joined by their relationships. */
export const wikiArt = (() => {
  const notes: [number, number, number][] = [
    [25, 14, 2], [12, 7, 1], [8, 18, 1], [17, 23, 1], [37, 6, 1], [43, 15, 1],
    [35, 23, 1], [20, 4, 0], [4, 11, 0], [47, 8, 0], [46, 22, 0], [27, 25, 0],
    [31, 11, 0],
  ];
  const links = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 7], [1, 8], [2, 8],
    [4, 9], [5, 9], [5, 10], [6, 10], [3, 11], [0, 12], [4, 12],
  ];
  const wires = new Set(
    links.flatMap(([a, b]) =>
      line([notes[a][0], notes[a][1]], [notes[b][0], notes[b][1]]),
    ),
  );
  return paint(52, 29, (x, y) => {
    const index = notes.findIndex(
      ([nx, ny, size]) => Math.abs(x - nx) <= size && Math.abs(y - ny) <= size,
    );
    if (index === 0) return "#ffd58a";
    if (index > 0) return notes[index][2] ? "#c3bbf5" : "#8d86cc";
    if (wires.has(at(x, y))) return "#57528f";
    return (x * 7 + y * 13) % 61 === 0 ? "#34356a" : "#22233f";
  });
})();

/** Night side entries: a moon whose phase and stars follow the entry number. */
export function moonCover(number: number): PixelArt {
  const phase = 2.6 + (number % 4) * 0.7;
  return paint(30, 19, (x, y) => {
    const disc = (x - 15) ** 2 + (y - 9) ** 2;
    const shadow = (x - 15 - phase) ** 2 + (y - 7) ** 2;
    if (disc <= 38 && shadow > 26) {
      return disc > 28 && x < 12 ? "#e0b86b" : "#ffd58a";
    }
    return (x * 17 + y * 29 + number * 5) % 67 === 0 && disc > 60
      ? "#c3bbf5"
      : "#1b1d40";
  });
}
