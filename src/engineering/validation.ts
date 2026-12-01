import { configSchema, type Config } from "../model/schema";
import { solarSizing } from "./solar";
import { batterySizing } from "./battery";
export type Status = "PASS" | "FAIL" | "WARNING" | "UNVERIFIED";
export interface Check {
  name: string;
  status: Status;
  detail: string;
}
export function validateDesign(c: Config): Check[] {
  const valid = configSchema.safeParse(c);
  if (!valid.success)
    return [
      {
        name: "Input completeness",
        status: "FAIL",
        detail: valid.error.issues[0].message,
      },
    ];
  const s = solarSizing(c),
    b = batterySizing(c),
    m = c.mission;
  const checks: Check[] = [];
  const test = (name: string, ok: boolean, detail: string) =>
    checks.push({ name, status: ok ? "PASS" : "FAIL", detail });
  test(
    "Orbital duration",
    Math.abs(m.sunlight + m.eclipse - m.period) <= 0.001,
    "Sunlight and eclipse must sum to the orbital period within 0.001 min.",
  );
  const complete =
    c.loads.source === "manual" ||
    [c.loads.sunMode, ...(m.eclipse > 0 ? [c.loads.eclipseMode] : [])].every(
      (mode) => c.components.some((r) => r.modes.includes(mode)),
    );
  test(
    "Input completeness",
    complete,
    "Each linked mission phase requires a populated operating mode.",
  );
  test(
    "Solar array power",
    s.margin >= -1e-9,
    "Selected EOL output must cover the direct load and eclipse recharge requirement.",
  );
  test(
    "Available panel area",
    s.reservedArea <= m.area + 1e-10,
    "The selected panel footprint including area reserve must fit the mission envelope.",
  );
  test(
    "Battery capacity",
    b.margin >= -1e-9,
    "Selected nominal energy must meet the EOL-adjusted sizing requirement.",
  );
  test(
    "Path efficiencies",
    [
      c.solar.direct,
      c.solar.eclipsePath,
      c.battery.discharge,
      c.battery.charge,
      ...c.components.map((r) => r.efficiency),
    ].every((v) => v > 0 && v <= 100),
    "Conversion efficiencies must be greater than 0% and at most 100%.",
  );
  test(
    "Depth of discharge",
    c.battery.dod > 0 && c.battery.dod <= 100,
    "Usable eclipse energy is limited by the design depth of discharge.",
  );
  const hardware = (name: string, ok: boolean | null, detail: string) =>
    checks.push({
      name,
      status: ok === null ? "UNVERIFIED" : ok ? "PASS" : "FAIL",
      detail,
    });
  const { hotVmp, coldVoc, converterMin, converterMax } = c.solar;
  hardware(
    "Solar converter voltage",
    hotVmp === null ||
      coldVoc === null ||
      converterMin === null ||
      converterMax === null
      ? null
      : hotVmp * c.array.series >= converterMin &&
          coldVoc * c.array.series <= converterMax,
    "Compare hot-cell Vmp and cold-cell Voc against the converter input window.",
  );
  const { inputMin, inputMax, maxCharge, maxDischarge } = c.battery;
  hardware(
    "Battery voltage window",
    inputMin === null || inputMax === null
      ? null
      : b.min >= inputMin && b.max <= inputMax,
    "The complete battery voltage range must fit the power interface input limits.",
  );
  const missingPeak =
    c.loads.source === "budget" &&
    c.components.some(
      (row) =>
        row.modes.includes(c.loads.eclipseMode) &&
        row.duty > 0 &&
        row.peak === null,
    );
  const dischargeStatus =
    maxDischarge === null
      ? null
      : b.peakCurrent > maxDischarge * c.pack.parallel
        ? false
        : missingPeak
          ? null
          : true;
  hardware(
    "Discharge current",
    dischargeStatus,
    "Check coincident peak load at minimum pack voltage. Linked mode requires explicit active-component peak ratings. Manual mode checks the specified eclipse design load.",
  );
  hardware(
    "Charge current",
    maxCharge === null ? null : b.chargeCurrent <= maxCharge * c.pack.parallel,
    "Average recharge current at nominal voltage must fit the selected parallel strings.",
  );
  const optical =
    (((c.solar.irradiance * c.solar.efficiency) / 100) * c.solar.cellArea) /
    10000;
  const electric = (c.solar.vmp * c.solar.imp * c.solar.irradiance) / 1367;
  checks.push({
    name: "Cell rating consistency",
    status: Math.abs(optical - electric) / electric > 0.05 ? "WARNING" : "PASS",
    detail:
      "Optical and electrical cell power estimates should agree within 5%. Check reference conditions.",
  });
  return checks;
}
export function overall(checks: Check[]): Status {
  return (
    (["FAIL", "WARNING", "UNVERIFIED", "PASS"] as const).find((s) =>
      checks.some((c) => c.status === s),
    ) ?? "UNVERIFIED"
  );
}
