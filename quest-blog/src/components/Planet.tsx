"use client";

import { useEffect, useRef, useState } from "react";

const TURN_MS = 1100;
// Few enough steps that the planet turns pixel by pixel rather than gliding.
const TURN_STEPS = 27;
const RADIUS_SQUARED = 175;

const day = {
  land: ["#bbdf8c", "#70b894", "#356d71"],
  sea: ["#668aac", "#3c597d", "#273956"],
};
const night = {
  land: ["#6567a8", "#4a4c86", "#343566"],
  sea: ["#383b74", "#2b2d5d", "#202248"],
};

/** Drives `turn` between 0 (day side) and 1 (night side), then calls back. */
export function usePlanetTurn(initial: 0 | 1) {
  const [turn, setTurn] = useState<number>(initial);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function start(target: 0 | 1, onDone: () => void) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return;
    }
    cancelAnimationFrame(frame.current);
    const from = turn;
    const began = performance.now();
    const step = (now: number) => {
      const time = Math.min(1, Math.max(0, (now - began) / TURN_MS));
      const eased = time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) ** 2;
      const next = from + (target - from) * eased;
      setTurn(Math.round(next * TURN_STEPS) / TURN_STEPS);
      if (time < 1) frame.current = requestAnimationFrame(step);
      else onDone();
    };
    frame.current = requestAnimationFrame(step);
  }

  return [turn, start] as const;
}

/** `turn` 0 shows the day side, 1 the night side. */
export default function Planet({ turn }: { turn: number }) {
  const angle = turn * Math.PI;
  const pixels = [];
  for (let y = -13; y <= 13; y++) {
    for (let x = -13; x <= 13; x++) {
      const depth = RADIUS_SQUARED - x * x - y * y;
      if (depth < 0) continue;
      // Where this pixel sits on the sphere once it has turned.
      const surface = x * Math.cos(angle) + Math.sqrt(depth) * Math.sin(angle);
      const land =
        Math.sin(surface * 0.47 + y * 0.35) +
          Math.cos(y * 0.6 - surface * 0.24) >
        0.55;
      const shade = x * 0.7 + y * 0.6;
      const tone = land
        ? shade < -3
          ? 0
          : shade < 7
            ? 1
            : 2
        : shade < -4
          ? 0
          : shade < 6
            ? 1
            : 2;
      // Night comes in from the right edge as the planet turns.
      const isNight = turn > 0 && x > 13 - turn * 27;
      const lit =
        isNight && land && Math.abs(Math.sin(x * 12.9 + y * 78.2) * 437) % 1 > 0.9;
      pixels.push(
        <rect
          key={`${x}-${y}`}
          x={238 + x * 9}
          y={202 + y * 9}
          width="9"
          height="9"
          fill={
            lit ? "#ffd58a" : (isNight ? night : day)[land ? "land" : "sea"][tone]
          }
        />,
      );
    }
  }
  return (
      <svg
        className="planet"
        viewBox="0 8 500 400"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="243"
          cy="207"
          r="172"
          stroke="#3a4560"
          strokeDasharray="3 9"
        />
        <ellipse
          cx="243"
          cy="215"
          rx="224"
          ry="70"
          transform="rotate(-23 243 215)"
          stroke="#546178"
        />
        <g shapeRendering="crispEdges">{pixels}</g>
        <path
          d="M43 274c24 31 139 10 249-36s183-100 163-124"
          stroke="#aab69b"
          strokeWidth="2"
        />
        <g fill="#d5e8a6">
          <path d="M407 65h5v5h5v5h-5v5h-5v-5h-5v-5h5zM95 331h4v4h4v4h-4v4h-4v-4h-4v-4h4z" />
          <rect x="68" y="125" width="4" height="4" />
          <rect x="393" y="332" width="4" height="4" />
        </g>
        <g fill="#7980b6">
          <rect x="150" y="43" width="4" height="4" />
          <rect x="444" y="262" width="4" height="4" />
          <rect x="190" y="383" width="4" height="4" />
        </g>
        {turn < 0.5 && (
          <g transform={`translate(${Math.round(Math.sin(angle) * -110)} 0)`}>
            <path d="M205 85v-23h5v-6h5v6h5v23z" fill="#e9e6cf" />
            <path d="M200 82h5v10h-5zm20 0h5v10h-5z" fill="#a9c779" />
            <path d="M210 89h5v14h-5" fill="#eac28a" />
          </g>
        )}
        {turn > 0.5 && (
          <g
            shapeRendering="crispEdges"
            transform={`translate(${Math.round(Math.sin(angle) * 110)} 0)`}
          >
            <path
              d="M229 139h27v9h-27zM220 148h45v9h-45zM211 157h63v9h-63z"
              fill="#a9a2e0"
            />
            <path d="M220 166h45v36h-45z" fill="#eceafd" />
            <path d="M238 175h9v27h-9z" fill="#ffd58a" />
          </g>
        )}
      </svg>
  );
}
