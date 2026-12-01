import { useState } from "react";
import { Sun, Moon, BatteryCharging, Zap, Scale } from "lucide-react";
import { useMission } from "../state";
import {
  Panel,
  PageTitle,
  Stat,
  DataList,
  fmt,
  Calculation,
} from "../components/UI";
import { energyBalance } from "../engineering/balance";
export function Balance() {
  const { c } = useMission(),
    [phase, setPhase] = useState<"sun" | "eclipse">("sun"),
    [soc, setSoc] = useState(90),
    b = energyBalance(c, phase, soc);
  return (
    <>
      <PageTitle
        title="EPS energy balance"
        description="Inspect an instantaneous bus-power snapshot at the selected battery state of charge."
      />
      <Panel title="Operating conditions">
        <div className="spread">
          <div className="segment">
            {(["sun", "eclipse"] as const).map((p) => (
              <button
                key={p}
                aria-pressed={phase === p}
                onClick={() => setPhase(p)}
              >
                {p === "sun" ? <Sun size={16} /> : <Moon size={16} />}{" "}
                {p === "sun" ? "Sunlight" : "Eclipse"}
              </button>
            ))}
          </div>
          <label className="range">
            State of charge{" "}
            <input
              type="range"
              min="0"
              max="100"
              value={soc}
              onChange={(e) => setSoc(+e.target.value)}
            />
            <b>{soc}%</b>
          </label>
        </div>
      </Panel>
      <div className="stats three">
        <Stat
          name="Solar power at bus"
          value={fmt(b.solar)}
          unit="W"
          detail="Selected array · EOL"
          icon={Sun}
        />
        <Stat
          name="Spacecraft load"
          value={fmt(b.load)}
          unit="W"
          detail={
            phase === "sun" ? "Sunlight design load" : "Eclipse design load"
          }
          tone="teal"
          icon={Zap}
        />
        <Stat
          name="Net bus power"
          value={fmt(b.net)}
          unit="W"
          detail={b.direction}
          tone="purple"
          icon={Scale}
        />
      </div>
      <Panel
        title={b.direction}
        icon={BatteryCharging}
        subtitle={
          b.net > 1e-10
            ? "Surplus is available for battery charging within the selected limits."
            : b.net < -1e-10
              ? "The battery must supply the solar generation shortfall."
              : "The simplified model requires zero net battery contribution."
        }
      >
        <DataList
          rows={[
            ["Stored EOL energy at selected SOC", fmt(b.stored) + " Wh"],
            ["Energy above discharge floor", fmt(b.available) + " Wh"],
            [
              "Battery contribution at bus",
              b.accepted === null
                ? "Unverified current limit"
                : fmt(b.accepted) + " W",
            ],
            [
              "Unserved load",
              b.unserved === null ? "Unverified" : fmt(b.unserved) + " W",
            ],
            [
              "Unused surplus",
              b.net > 0 && b.accepted === null
                ? "Unverified"
                : fmt(Math.max(0, b.net - (b.accepted ?? 0))) + " W",
            ],
          ]}
        />
        <Calculation>
          <p>
            Net bus power = solar EOL watts × direct efficiency − phase load ={" "}
            {fmt(b.solar)} − {fmt(b.load)} = {fmt(b.net)} W.
          </p>
          <p>
            The snapshot clips charge and discharge to the known cell-current
            limit and selected parallel count. Charging stops at full SOC.
            Discharge stops at the allowable depth-of-discharge floor.
          </p>
        </Calculation>
      </Panel>
    </>
  );
}
