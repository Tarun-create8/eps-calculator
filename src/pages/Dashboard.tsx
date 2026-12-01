import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import {
  Activity,
  BatteryCharging,
  ChartNoAxesColumn,
  ClipboardCheck,
  Grid2X2,
  Orbit,
  Satellite,
  SlidersHorizontal,
  Sun,
  Zap,
  Layers3,
} from "lucide-react";
import { useMission, navigate } from "../state";
import {
  fmt,
  fixed,
  Stat,
  PageTitle,
  Panel,
  Badge,
  DataList,
} from "../components/UI";
import { phaseLoads, modeBudget } from "../engineering/budget";
import { solarSizing } from "../engineering/solar";
import { batterySizing } from "../engineering/battery";
import { overall, validateDesign } from "../engineering/validation";
import { topologyName } from "../model/schema";
import OrbitDiagram from "../components/OrbitDiagram";
import SpacecraftDiagram from "../components/SpacecraftDiagram";
export function Dashboard() {
  const { c } = useMission(),
    m = c.mission,
    load = phaseLoads(c),
    s = solarSizing(c),
    b = batterySizing(c),
    checks = validateDesign(c);
  const [life, setLife] = useState("EOL"),
    [mode, setMode] = useState(c.loads.sunMode);
  const total = m.sunlight + m.eclipse,
    gen = ((life === "EOL" ? s.eol : s.bol) * c.solar.direct) / 100;
  const times = [
    ...new Set([
      0,
      ...Array.from({ length: 41 }, (_, i) => (total * i) / 40),
      m.sunlight,
      total,
    ]),
  ].sort((a, b) => a - b);
  const chart = times.map((t) => {
    const sun = t < m.sunlight || m.eclipse === 0;
    return {
      minute: t,
      generation: sun ? gen : 0,
      load: sun ? load.sun : load.eclipse,
    };
  });
  const modeData = modeBudget(c, mode),
    groups = Object.entries(
      modeData.rows.reduce<Record<string, number>>(
        (r, v) => ({ ...r, [v.subsystem]: (r[v.subsystem] ?? 0) + v.bus }),
        {},
      ),
    ).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <PageTitle
        title="Mission dashboard"
        description="Spacecraft power generation, storage, and orbital performance."
        action={
          <button className="btn" onClick={() => navigate("mission")}>
            <SlidersHorizontal />
            Configure mission
          </button>
        }
      />
      <section className="mission-banner">
        <div className="mission-name">
          <div className="eyebrow">
            <span className="live-dot" />
            Active mission
          </div>
          <h2>{m.name}</h2>
          <span className="mission-type">
            <Satellite size={14} />
            {m.satellite}
          </span>
        </div>
        <div className="banner-meta">
          <div>
            <small>Orbit period</small>
            <strong>
              {fmt(m.period)} <i>min</i>
            </strong>
          </div>
          <div>
            <small>Bus voltage</small>
            <strong>
              {fmt(m.bus)} <i>V</i>
            </strong>
          </div>
          <div>
            <small>Mission life</small>
            <strong>
              {fmt(m.lifetime)} <i>yr</i>
            </strong>
          </div>
        </div>
        <div className="craft">
          <SpacecraftDiagram
            series={c.array.series}
            parallel={c.array.parallel}
          />
        </div>
      </section>
      <div className="stats">
        <Stat
          name="Spacecraft load"
          value={fixed(load.sun)}
          unit="W"
          detail={
            c.loads.source === "manual"
              ? "Manual sunlight design load"
              : c.loads.sunMode + " mode · design load"
          }
          icon={Zap}
        />
        <Stat
          name="Required array power"
          value={fixed(s.required)}
          unit="W"
          detail="Sunlight + eclipse recharge"
          icon={Sun}
          tone="gold"
        />
        <Stat
          name="Generated EOL power"
          value={fixed(s.eol)}
          unit="W"
          detail={fmt(s.bol) + " W at beginning of life"}
          icon={Grid2X2}
          tone="teal"
        />
        <Stat
          name="Required battery energy"
          value={fixed(b.required)}
          unit="Wh"
          detail={fmt(b.capacity) + " Ah at " + fmt(m.bus) + " V"}
          icon={BatteryCharging}
          tone="purple"
        />
      </div>
      <div className="chart-row">
        <Panel
          title="Orbital power profile"
          subtitle="Bus power across one orbit"
          icon={Activity}
          action={
            <div className="segment small">
              {["EOL", "BOL"].map((x) => (
                <button
                  key={x}
                  aria-pressed={x === life}
                  onClick={() => setLife(x)}
                >
                  {x}
                </button>
              ))}
            </div>
          }
        >
          <div className="chart-legend">
            <span>
              <i className="line amber-line" />
              Solar generation
            </span>
            <span>
              <i className="line teal-line" />
              Spacecraft load
            </span>
            <small>Power (W)</small>
          </div>
          <div
            className="plot"
            role="img"
            aria-label={
              "Sunlight generation " +
              fmt(gen) +
              " watts; sunlight load " +
              fmt(load.sun) +
              " watts and eclipse load " +
              fmt(load.eclipse) +
              " watts."
            }
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chart}
                margin={{ top: 10, right: 15, left: -17, bottom: 2 }}
              >
                <defs>
                  <linearGradient id="powerfill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#eeb05a" stopOpacity={0.22} />
                    <stop
                      offset="100%"
                      stopColor="#eeb05a"
                      stopOpacity={0.015}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--line)"
                  strokeDasharray="3 5"
                  vertical={false}
                />
                <XAxis
                  type="number"
                  dataKey="minute"
                  domain={[0, total]}
                  ticks={[0, total * 0.25, total * 0.5, total * 0.75, total]}
                  tickFormatter={(v) => fmt(v, 0)}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  width={48}
                />
                <Tooltip
                  separator=" · "
                  labelFormatter={(v) => fmt(Number(v)) + " min"}
                  formatter={(v: number) => fmt(v) + " W"}
                  contentStyle={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                    borderRadius: 6,
                    color: "var(--text)",
                  }}
                />
                <ReferenceLine
                  x={m.sunlight}
                  stroke="var(--muted)"
                  strokeDasharray="3 4"
                />
                <Area
                  type="stepAfter"
                  name="Solar generation"
                  dataKey="generation"
                  stroke="var(--amber)"
                  strokeWidth={2.5}
                  fill="url(#powerfill)"
                  isAnimationActive={false}
                />
                <Area
                  type="stepAfter"
                  name="Spacecraft load"
                  dataKey="load"
                  stroke="var(--teal)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  fill="transparent"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="axis-label">Orbit time (min)</div>
        </Panel>
        <Panel
          title="Orbit phases"
          icon={Orbit}
          subtitle="Sunlight and eclipse geometry"
        >
          <OrbitDiagram sunlight={m.sunlight} eclipse={m.eclipse} />
          <div className="phase-bar">
            <i style={{ width: (100 * m.sunlight) / total + "%" }} />
          </div>
          <div className="phase-ratio">
            <span>{fmt((100 * m.sunlight) / total, 1)}% sunlight</span>
            <span>{fmt((100 * m.eclipse) / total, 1)}% eclipse</span>
          </div>
        </Panel>
      </div>
      <div className="two-cols">
        <Panel
          icon={ChartNoAxesColumn}
          title="Subsystem consumption"
          subtitle="Average bus power before mission reserve"
          action={
            <select
              aria-label="Consumption operating mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              {c.modes.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          }
        >
          <div className="bars">
            {groups.map(([key, val]) => (
              <div className="bar-row" key={key}>
                <span>{key}</span>
                <div>
                  <i
                    style={{
                      width:
                        (groups[0][1] > 0 ? (val / groups[0][1]) * 100 : 0) +
                        "%",
                    }}
                  />
                </div>
                <b>{fmt(val)} W</b>
              </div>
            ))}
            {groups.length === 0 && <p>No active components in this mode.</p>}
          </div>
        </Panel>
        <Panel icon={Layers3} title="Selected configuration">
          <DataList
            rows={[
              [
                "Solar array",
                topologyName(c.array) + " · " + s.count + " cells",
              ],
              ["Physical panel area", fmt(s.panelArea, 3) + " m²"],
              [
                "Battery pack",
                topologyName(c.pack) + " · " + fmt(b.selectedEnergy) + " Wh",
              ],
              ["Usable EOL bus energy", fmt(b.usable) + " Wh"],
            ]}
          />
          <button className="text-btn" onClick={() => navigate("compare")}>
            Compare configurations
          </button>
        </Panel>
      </div>
      <Panel
        title="Design validation"
        icon={ClipboardCheck}
        action={<Badge status={overall(checks)} />}
      >
        <div className="spread">
          <p>
            {checks.filter((x) => x.status === "PASS").length} of{" "}
            {checks.length} checks pass.{" "}
            {checks.filter((x) => x.status === "UNVERIFIED").length} await
            hardware specifications.
          </p>
          <button className="btn" onClick={() => navigate("validation")}>
            Review checks
          </button>
        </div>
      </Panel>
    </>
  );
}
