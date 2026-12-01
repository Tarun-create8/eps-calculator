import { useId, useState } from "react";

type OrbitDiagramProps = {
  sunlight: number;
  eclipse: number;
};

type Phase = "Sunlight" | "Eclipse";

const center = { x: 180, y: 77 };
const globeRadius = 39;
const radians = Math.PI / 180;
const longitudeOfView = 14 * radians;
const latitudeOfView = 16 * radians;

// Orthographic projection with the back hemisphere removed.
function project(longitude: number, latitude: number) {
  const lon = longitude * radians - longitudeOfView;
  const lat = latitude * radians;
  const x = Math.cos(lat) * Math.sin(lon);
  const y =
    Math.cos(latitudeOfView) * Math.sin(lat) -
    Math.sin(latitudeOfView) * Math.cos(lat) * Math.cos(lon);
  const depth =
    Math.sin(latitudeOfView) * Math.sin(lat) +
    Math.cos(latitudeOfView) * Math.cos(lat) * Math.cos(lon);
  return {
    x: center.x + globeRadius * x,
    y: center.y - globeRadius * y,
    depth,
  };
}

function surfaceLine(points: number[][]) {
  let path = "";
  let visible = false;
  for (const [longitude, latitude] of points) {
    const point = project(longitude, latitude);
    if (point.depth >= 0) {
      path += `${visible ? "L" : "M"}${point.x.toFixed(2)} ${point.y.toFixed(2)} `;
    }
    visible = point.depth >= 0;
  }
  return path;
}

const parallels = [-60, -40, -20, 0, 20, 40, 60, 80].map((latitude) =>
  surfaceLine(
    Array.from({ length: 121 }, (_, index) => [-180 + index * 3, latitude]),
  ),
);
const meridians = Array.from({ length: 18 }, (_, i) =>
  surfaceLine(
    Array.from({ length: 61 }, (_, j) => [-180 + i * 20, -90 + j * 3]),
  ),
);

const orbitTilt = -17;
const orbitX = 120;
const orbitY = 42;
const phaseStart = 35 * radians;

function positionOnOrbit(fraction: number) {
  const angle = phaseStart + 2 * Math.PI * fraction;
  return {
    x: center.x + orbitX * Math.cos(angle),
    y: center.y + orbitY * Math.sin(angle),
  };
}

function orbitArc(from: number, to: number) {
  if (to <= from) return "";
  const start = positionOnOrbit(from);
  const middle = positionOnOrbit((from + to) / 2);
  const end = positionOnOrbit(to);
  // Two arcs also handle a phase that occupies the complete orbit.
  return `M${start.x} ${start.y} A${orbitX} ${orbitY} 0 0 1 ${middle.x} ${middle.y} A${orbitX} ${orbitY} 0 0 1 ${end.x} ${end.y}`;
}

const stars = [
  [27, 42],
  [46, 109],
  [82, 17],
  [101, 124],
  [127, 39],
  [150, 143],
  [191, 12],
  [228, 104],
  [258, 28],
  [288, 130],
  [318, 87],
  [339, 23],
];
const formatMinutes = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

export function OrbitDiagram({ sunlight, eclipse }: OrbitDiagramProps) {
  const id = useId().replace(/:/g, "");
  const [selected, setSelected] = useState<Phase>("Sunlight");
  const valid =
    Number.isFinite(sunlight) &&
    Number.isFinite(eclipse) &&
    sunlight >= 0 &&
    eclipse >= 0 &&
    sunlight + eclipse > 0;
  const fraction = valid ? sunlight / (sunlight + eclipse) : 0;
  const phase: Phase =
    selected === "Sunlight" && sunlight === 0
      ? "Eclipse"
      : selected === "Eclipse" && eclipse === 0
        ? "Sunlight"
        : selected;
  const position = positionOnOrbit(
    phase === "Sunlight" ? fraction / 2 : (1 + fraction) / 2,
  );
  const sunlightColor = "var(--orbit-sun, #f4b85e)";
  const eclipseColor = "var(--orbit-eclipse, #849fd1)";
  const activeColor = phase === "Sunlight" ? sunlightColor : eclipseColor;
  const rotation = `rotate(${orbitTilt} ${center.x} ${center.y})`;

  return (
    <figure style={{ margin: 0, width: "100%", minWidth: 0 }}>
      <svg
        viewBox="0 0 360 156"
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          maxHeight: 248,
        }}
      >
        <title id={`${id}-title`}>Orbital sunlight and eclipse phases</title>
        <desc id={`${id}-desc`}>
          {valid
            ? `Sunlight lasts ${formatMinutes.format(sunlight)} minutes and eclipse lasts ${formatMinutes.format(eclipse)} minutes. The spacecraft marker shows the midpoint of the ${phase.toLowerCase()} phase. Orbit shown in schematic projection.`
            : "Enter valid sunlight and eclipse durations to display the orbit."}
        </desc>
        <defs>
          <radialGradient id={`${id}-surface`} cx="28%" cy="26%" r="92%">
            <stop offset="0" stopColor="var(--orbit-globe-lit, #225a69)" />
            <stop offset=".55" stopColor="var(--orbit-globe-mid, #113643)" />
            <stop offset="1" stopColor="var(--orbit-globe-dark, #071c2b)" />
          </radialGradient>
          <pattern
            id={`${id}-grid`}
            width="18"
            height="18"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M18 0H0V18"
              fill="none"
              stroke="currentColor"
              opacity=".12"
              strokeWidth=".5"
            />
          </pattern>
          <clipPath id={`${id}-front`}>
            <rect x="0" y={center.y} width="360" height="100" />
          </clipPath>
          <g id={`${id}-orbit`} fill="none" strokeLinecap="round">
            <path
              d={orbitArc(0, fraction)}
              stroke={sunlightColor}
              strokeWidth="1.8"
            />
            <path
              d={orbitArc(fraction, 1)}
              stroke={eclipseColor}
              strokeWidth="1.7"
              strokeDasharray="3 4"
            />
          </g>
        </defs>
        <rect width="360" height="156" fill={`url(#${id}-grid)`} />
        <g fill="currentColor" opacity=".33">
          {stars.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r=".8" />
          ))}
        </g>
        <g transform={rotation}>{valid && <use href={`#${id}-orbit`} />}</g>
        <circle
          cx={center.x}
          cy={center.y}
          r={globeRadius + 3}
          fill="none"
          stroke="#50a8b0"
          opacity=".18"
        />
        <circle
          cx={center.x}
          cy={center.y}
          r={globeRadius}
          fill={`url(#${id}-surface)`}
          stroke="#66a5b4"
          strokeWidth="1"
        />
        <g
          fill="none"
          stroke="#6dbecc"
          strokeWidth=".63"
          opacity=".78"
          transform={`rotate(-11 ${center.x} ${center.y})`}
        >
          {[...meridians, ...parallels].map((path, i) => (
            <path key={i} d={path} />
          ))}
        </g>
        {valid && (
          <g transform={rotation}>
            <use href={`#${id}-orbit`} clipPath={`url(#${id}-front)`} />
            <g
              transform={`translate(${position.x} ${position.y}) rotate(-17)`}
              stroke={activeColor}
              strokeWidth="1.3"
            >
              <path d="M-6 0H6" />
              <rect
                x="-3"
                y="-3.5"
                width="6"
                height="7"
                rx=".8"
                fill={activeColor}
              />
              <g fill="var(--orbit-globe-dark, #071c2b)">
                <rect x="-11" y="-3" width="6" height="6" rx=".45" />
                <rect x="5" y="-3" width="6" height="6" rx=".45" />
              </g>
            </g>
          </g>
        )}
      </svg>
      <figcaption
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "1rem",
          flexWrap: "wrap",
          margin: "4px 0 0",
        }}
      >
        {(["Sunlight", "Eclipse"] as const).map((name) => {
          const minutes = name === "Sunlight" ? sunlight : eclipse;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={phase === name && valid}
              aria-label={`Show spacecraft in ${name.toLowerCase()}`}
              disabled={!valid || minutes === 0}
              title={`Show spacecraft at the midpoint of ${name.toLowerCase()}`}
              onClick={() => setSelected(name)}
              style={{
                display: "inline-flex",
                gap: ".4rem",
                alignItems: "center",
                color: "inherit",
                fontFamily: "inherit",
                fontSize: ".82rem",
                fontWeight: 500,
                background: "transparent",
                border: 0,
                borderRadius: 3,
                padding: "5px 2px",
                cursor: valid && minutes > 0 ? "pointer" : "default",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: "inline-block",
                  width: 13,
                  borderTop:
                    name === "Sunlight"
                      ? `2px solid ${sunlightColor}`
                      : `2px dashed ${eclipseColor}`,
                }}
              />
              {name}{" "}
              <span
                style={{ fontVariantNumeric: "tabular-nums", opacity: 0.8 }}
              >
                {valid ? `${formatMinutes.format(minutes)} min` : "—"}
              </span>
            </button>
          );
        })}
      </figcaption>
    </figure>
  );
}

export default OrbitDiagram;
