import { useMission } from "../state";
import type { Config } from "../model/schema";
import { Field, Select } from "./UI";
type Group = "mission" | "solar" | "battery";
type Param<G extends Group> = [
  keyof Config[G],
  string,
  string,
  number,
  number?,
  string?,
];
export const missionTime: Param<"mission">[] = [
  ["period", "Orbital period", "min", 0.000001],
  ["sunlight", "Sunlight duration", "min", 0.000001],
  ["eclipse", "Eclipse duration", "min", 0],
  ["lifetime", "Mission lifetime", "yr", 0, 100],
];
export const missionDesign: Param<"mission">[] = [
  ["bus", "Nominal bus voltage", "V", 0.000001],
  [
    "margin",
    "Power design margin",
    "%",
    0,
    100,
    "Applied once to linked operating-mode loads.",
  ],
  ["area", "Available solar panel area", "m²", 0.000001],
];
export const solarCell: Param<"solar">[] = [
  ["irradiance", "AM0 solar irradiance", "W/m²", 0.000001],
  ["efficiency", "Cell efficiency", "%", 0.000001, 100],
  [
    "vmp",
    "Cell Vmp",
    "V",
    0.000001,
    undefined,
    "Voltage at maximum power under reference conditions.",
  ],
  ["voc", "Cell Voc", "V", 0.000001, undefined, "Open-circuit voltage."],
  ["imp", "Cell Imp", "A", 0.000001],
  ["isc", "Cell Isc", "A", 0.000001],
  ["cellArea", "Active cell area", "cm²", 0.000001],
  ["mass", "Cell-only mass", "g", 0.000001],
];
export const solarPath: Param<"solar">[] = [
  ["incidence", "Incidence angle", "°", 0, 89.999],
  [
    "initial",
    "Initial derating factor",
    "%",
    0.000001,
    100,
    "Remaining output after initial assembly and operating losses.",
  ],
  ["degradation", "Annual degradation", "%/yr", 0, 99],
  [
    "packing",
    "Packing factor",
    "%",
    0.000001,
    100,
    "Fraction of the panel footprint covered by active cells.",
  ],
  ["direct", "Sunlight path efficiency", "%", 0.000001, 100],
  [
    "eclipsePath",
    "Eclipse energy-path efficiency",
    "%",
    0.000001,
    100,
    "Lumped array-to-eclipse-load efficiency, including charging and discharge.",
  ],
  ["margin", "Array power margin", "%", 0, 100],
  ["areaMargin", "Physical area reserve", "%", 0, 100],
];
export const solarHardware: Param<"solar">[] = [
  ["hotVmp", "Vmp at hottest operating cell temperature", "V/cell", 0.000001],
  ["coldVoc", "Voc at coldest operating cell temperature", "V/cell", 0.000001],
  ["converterMin", "Converter minimum operating input", "V", 0.000001],
  ["converterMax", "Converter maximum safe input", "V", 0.000001],
];
export const batteryCell: Param<"battery">[] = [
  ["nominal", "Nominal cell voltage", "V", 0.000001],
  ["min", "Minimum cell voltage", "V", 0.000001],
  ["max", "Maximum cell voltage", "V", 0.000001],
  ["capacity", "Cell capacity", "Ah", 0.000001],
  ["maxCharge", "Maximum cell charge current", "A", 0.000001],
  ["maxDischarge", "Maximum cell discharge current", "A", 0.000001],
  ["mass", "Cell-only mass", "g", 0.000001],
];
export const batteryDesign: Param<"battery">[] = [
  ["charge", "Charge efficiency", "%", 0.000001, 100],
  ["discharge", "Discharge efficiency", "%", 0.000001, 100],
  [
    "dod",
    "Allowable depth of discharge",
    "%",
    0.000001,
    100,
    "Fraction of remaining EOL storage available for eclipse operation.",
  ],
  ["retention", "EOL capacity retention", "%", 0.000001, 100],
  ["margin", "Battery sizing margin", "%", 0, 100],
];
export const batteryHardware: Param<"battery">[] = [
  ["inputMin", "Interface minimum input", "V", 0.000001],
  ["inputMax", "Interface maximum input", "V", 0.000001],
];
const optional = new Set([
  "maxCharge",
  "maxDischarge",
  "hotVmp",
  "coldVoc",
  "converterMin",
  "converterMax",
  "inputMin",
  "inputMax",
]);
export function Parameters<G extends Group>({
  group,
  fields,
}: {
  group: G;
  fields: Param<G>[];
}) {
  const { c, update } = useMission();
  return (
    <div className="fields">
      {fields.map(([key, label, unit, min, max, tip]) => (
        <Field
          key={String(key)}
          label={label}
          unit={unit}
          min={min}
          max={max}
          tip={tip}
          optional={optional.has(String(key))}
          value={c[group][key] as number | null}
          change={(v) => update(group, { ...c[group], [key]: v })}
        />
      ))}
    </div>
  );
}
export function LoadControls() {
  const { c, update } = useMission(),
    l = c.loads;
  return (
    <>
      <div className="segment" aria-label="Load source">
        {(["budget", "manual"] as const).map((x) => (
          <button
            key={x}
            aria-pressed={l.source === x}
            onClick={() => update("loads", { ...l, source: x })}
          >
            {x === "budget" ? "Linked power budget" : "Manual design loads"}
          </button>
        ))}
      </div>
      <div className="fields">
        {l.source === "budget" ? (
          <>
            <Select
              label="Sunlight operating mode"
              value={l.sunMode}
              options={c.modes}
              change={(sunMode) => update("loads", { ...l, sunMode })}
            />
            <Select
              label="Eclipse operating mode"
              value={l.eclipseMode}
              options={c.modes}
              change={(eclipseMode) => update("loads", { ...l, eclipseMode })}
            />
          </>
        ) : (
          <>
            <Field
              label="Sunlight design load"
              value={l.sun}
              unit="W"
              change={(sun) => update("loads", { ...l, sun: sun! })}
            />
            <Field
              label="Eclipse design load"
              value={l.eclipse}
              unit="W"
              change={(eclipse) => update("loads", { ...l, eclipse: eclipse! })}
            />
          </>
        )}
      </div>
    </>
  );
}
export function TopologyFields({ which }: { which: "array" | "pack" }) {
  const { c, update } = useMission();
  return (
    <div className="fields">
      {(["series", "parallel"] as const).map((k) => (
        <Field
          key={k}
          label={k === "series" ? "Cells in series" : "Parallel strings"}
          value={c[which][k]}
          unit={k === "series" ? "S" : "P"}
          min={1}
          max={10000}
          integer
          change={(v) => update(which, { ...c[which], [k]: v })}
        />
      ))}
    </div>
  );
}
