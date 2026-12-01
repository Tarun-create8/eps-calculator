import { useId } from "react";

type SpacecraftDiagramProps = {
  series: number;
  parallel: number;
};

type Point = [number, number];
type Face = (u: number, v: number) => Point;

const gold = "#deb477";
const darkGold = "#a48256";
const cyan = "#579299";
const outline = "#263f49";

function point(x: number, y: number, z: number): Point {
  return [127 + 27 * x - 31 * y, 80 - 10 * x - 20 * y - 35 * z];
}

function polygon(face: Face, coordinates: number[][]) {
  return coordinates.map(([u, v]) => face(u, v).join(",")).join(" ");
}

const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

function Panel({
  face,
  columns,
  rows,
  cellFill,
}: {
  face: Face;
  columns: number;
  rows: number;
  cellFill: string;
}) {
  return (
    <g strokeLinejoin="round">
      <polygon
        points={polygon(face, corners)}
        fill="#152c36"
        stroke={gold}
        strokeWidth="1.05"
      />
      {Array.from({ length: columns * rows }, (_, i) => {
        const column = i % columns;
        const row = Math.floor(i / columns);
        const cell: Face = (u, v) =>
          face(
            (column + 0.07 + 0.86 * u) / columns,
            (row + 0.1 + 0.8 * v) / rows,
          );
        return (
          <g key={i}>
            <polygon
              points={polygon(cell, [
                [0.13, 0],
                [1, 0],
                [1, 0.82],
                [0.87, 1],
                [0, 1],
                [0, 0.18],
              ])}
              fill={cellFill}
              stroke={cyan}
              strokeWidth=".45"
            />
            <polyline
              points={polygon(cell, [
                [0.1, 0.5],
                [0.95, 0.5],
              ])}
              fill="none"
              stroke={cyan}
              strokeWidth=".3"
            />
          </g>
        );
      })}
    </g>
  );
}

/** The drawing represents a deployable-array topology. The annotation is the electrical configuration. */
export function SpacecraftDiagram({
  series,
  parallel,
}: SpacecraftDiagramProps) {
  const id = useId().replace(/:/g, "");
  const valid =
    Number.isSafeInteger(series) &&
    series > 0 &&
    Number.isSafeInteger(parallel) &&
    parallel > 0;
  const label = valid ? `${series}S${parallel}P` : "—";
  const top: Face = (u, v) => point(u, v, 1);
  const left: Face = (u, v) => point(0, u, v);
  const right: Face = (u, v) => point(u, 0, v);
  const wing =
    (side: "left" | "right"): Face =>
    (u, v) =>
      point(
        side === "right" ? 1.16 + 2.09 * u : -0.16 - 2.09 * u,
        0.02 + 0.94 * v,
        0.5,
      );
  const cellFill = `url(#${id}-cells)`;
  return (
    <svg
      role="img"
      aria-labelledby={`${id}-title`}
      viewBox="0 0 230 105"
      width="230"
      height="105"
      style={{
        display: "block",
        maxWidth: "100%",
        height: "auto",
        flexShrink: 1,
      }}
    >
      <title id={`${id}-title`}>
        CubeSat with deployed solar wings, {label} electrical configuration
      </title>
      <defs>
        <linearGradient
          id={`${id}-cells`}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor="#2b5760" />
          <stop offset="1" stopColor="#163945" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke={outline}
        strokeWidth=".65"
        strokeDasharray="2 4"
        aria-hidden="true"
      >
        <path d="M16 89 217 14 M65 22 180 96" />
      </g>
      <g strokeLinecap="round" strokeLinejoin="round">
        {(["left", "right"] as const).map((side) => {
          const hinge = side === "left" ? 0 : 1;
          const edge = hinge + (side === "left" ? -0.17 : 0.17);
          return (
            <g key={side}>
              {[0.2, 0.76].map((y) => (
                <polyline
                  key={y}
                  points={[point(hinge, y, 0.5), point(edge, y, 0.5)].join(" ")}
                  fill="none"
                  stroke={gold}
                  strokeWidth="1.7"
                />
              ))}
              <Panel
                face={wing(side)}
                columns={5}
                rows={2}
                cellFill={cellFill}
              />
            </g>
          );
        })}
        <polygon
          points={polygon(left, corners)}
          fill="#202f36"
          stroke={gold}
          strokeWidth="1.15"
        />
        <polygon
          points={polygon(right, corners)}
          fill="#142d35"
          stroke={gold}
          strokeWidth="1.15"
        />
        <polygon
          points={polygon(top, corners)}
          fill="#283b40"
          stroke={gold}
          strokeWidth="1.15"
        />
        <Panel
          face={(u, v) => right(0.12 + 0.76 * u, 0.11 + 0.78 * v)}
          columns={2}
          rows={3}
          cellFill={cellFill}
        />
        {[0.07, 0.5].map((v) => (
          <g key={v}>
            <polygon
              points={polygon(left, [
                [0.12, v],
                [0.86, v],
                [0.86, v + 0.36],
                [0.12, v + 0.36],
              ])}
              fill="#1a3037"
              stroke={darkGold}
              strokeWidth=".65"
            />
            {[0.17, 0.81].flatMap((u) =>
              [0.04, 0.32].map((d) => {
                const [x, y] = left(u, v + d);
                return (
                  <circle key={`${u}-${d}`} cx={x} cy={y} r=".65" fill={gold} />
                );
              }),
            )}
            {[0.12, 0.18, 0.24].map((d) => (
              <polyline
                key={d}
                points={polygon(left, [
                  [0.3, v + d],
                  [0.67, v + d],
                ])}
                fill="none"
                stroke={cyan}
                strokeWidth=".6"
              />
            ))}
          </g>
        ))}
        <polygon
          points={polygon(top, [
            [0.11, 0.12],
            [0.88, 0.12],
            [0.88, 0.88],
            [0.11, 0.88],
          ])}
          fill="none"
          stroke={darkGold}
          strokeWidth=".7"
        />
        <polygon
          points={polygon(top, [
            [0.27, 0.29],
            [0.7, 0.29],
            [0.7, 0.71],
            [0.27, 0.71],
          ])}
          fill="#596063"
          stroke={gold}
          strokeWidth=".8"
        />
        {[
          [0, 0],
          [1, 0],
          [0, 1],
        ].map(([u, v]) => (
          <g key={`${u}-${v}`}>
            <polyline
              points={[point(u, v, -0.035), point(u, v, 1.04)].join(" ")}
              stroke="#364147"
              fill="none"
              strokeWidth="3"
            />
            <polyline
              points={[point(u, v, -0.035), point(u, v, 1.04)].join(" ")}
              stroke={gold}
              fill="none"
              strokeWidth="1.25"
            />
            {[-0.035, 0.98].map((z) => (
              <polyline
                key={z}
                points={[point(u - 0.04, v, z), point(u + 0.065, v, z)].join(
                  " ",
                )}
                stroke={gold}
                fill="none"
                strokeWidth="2"
              />
            ))}
          </g>
        ))}
        <g stroke={gold} fill="none">
          <polyline
            points={polygon(top, [
              [0.12, 0.8],
              [0.14, 0.8],
            ])}
            strokeWidth="3"
          />
          <path
            d={`M${top(0.13, 0.8).join(" ")} l-2.6 -12.4`}
            strokeWidth=".85"
          />
        </g>
      </g>
      <g fill="none" stroke={darkGold} strokeWidth=".7">
        <path d="M154 64 168 78h8" />
        <circle cx="154" cy="64" r="1.5" fill={gold} />
      </g>
      <text
        x="179"
        y="81"
        fill={gold}
        fontSize="9.5"
        fontFamily="ui-monospace, monospace"
        letterSpacing=".5"
      >
        {label}
      </text>
    </svg>
  );
}

export default SpacecraftDiagram;
