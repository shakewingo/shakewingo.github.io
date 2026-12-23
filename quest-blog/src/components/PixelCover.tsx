import type { PixelArt } from "@/lib/pixel-art";

export default function PixelCover({ art }: { art: PixelArt }) {
  return (
    <svg
      className="pixel-cover"
      viewBox={`0 0 ${art.width} ${art.height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {art.paths.map(([color, path]) => (
        <path key={color} fill={color} d={path} />
      ))}
    </svg>
  );
}
