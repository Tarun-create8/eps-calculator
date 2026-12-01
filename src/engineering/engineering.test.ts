import { describe, it, expect } from "vitest";
import { defaults } from "../model/defaults";
import { configSchema, type Config } from "../model/schema";
import { modeBudget, componentPower, phaseLoads } from "./budget";
import { solarSizing } from "./solar";
import { batterySizing } from "./battery";
import { energyBalance } from "./balance";
import { overall, validateDesign } from "./validation";
import { reportCsv } from "./report";

function reference() {
  const c = structuredClone(defaults);
  c.loads.source = "manual";
  c.array = { series: 16, parallel: 5 };
  return c;
}
describe("independent workbook controls", () => {
  it("applies quantity, converter loss, and reserve once", () => {
    const c = reference();
    c.components = [
      {
        ...c.components[0],
        quantity: 4,
        voltage: 3.3,
        current: 0.0056,
        duty: 100,
        efficiency: 87,
        peak: null,
        nominal: null,
      },
    ];
    const b = modeBudget(c, "Eclipse");
    expect(b.bus).toBeCloseTo(0.08496551724, 10);
    expect(b.loss).toBeCloseTo(0.01104551724, 10);
    expect(b.design).toBeCloseTo(0.10195862069, 10);
  });
  it("recovers the 37 W orbital requirement from separate path energies", () => {
    const s = solarSizing(reference());
    expect(s.sunEnergy).toBeCloseTo(39.15833333333, 9);
    expect(s.eclipseEnergy).toBeCloseTo(21.89166666667, 9);
    expect(s.required).toBeCloseTo(80.7250656168, 9);
    expect(s.bolDensity).toBeCloseTo(287.65590258, 7);
    expect(s.eolDensity).toBeCloseTo(279.74536526, 7);
    expect(s.activeArea).toBeCloseTo(0.288566230728, 10);
    expect(s.requiredCells).toBe(78);
  });
  it("evaluates the selected 16S5P hardware using its own string count", () => {
    const s = solarSizing(reference());
    expect(s.count).toBe(80);
    expect(s.vmp).toBeCloseTo(42.4);
    expect(s.voc).toBeCloseTo(48.8);
    expect(s.imp).toBeCloseTo(2.85);
    expect(s.isc).toBe(3);
    expect(s.reference).toBeCloseTo(120.84);
    expect(s.bol).toBeCloseTo(85.3295053293, 9);
    expect(s.eol).toBeCloseTo(82.9829439327, 9);
    expect(s.margin).toBeCloseTo(2.2578783159, 9);
    expect(s.panelArea).toBeCloseTo(0.3288888889, 9);
    expect(s.reservedArea).toBeCloseTo(0.3617777778, 9);
    expect(s.mass).toBeCloseTo(0.0696);
  });
  it("reproduces the 8S2P battery reference and recharge interfaces", () => {
    const b = batterySizing(reference());
    expect(b.required).toBeCloseTo(152.025462963, 8);
    expect(b.capacity).toBeCloseTo(5.2786619084, 8);
    expect([b.series, b.parallel, b.count]).toEqual([8, 2, 16]);
    expect(b.selectedEnergy).toBeCloseTo(201.6);
    expect(b.usable).toBeCloseTo(29.0304);
    expect(b.dischargeCurrent).toBeCloseTo(1.6059027778, 9);
    expect(b.chargePower).toBeCloseTo(25.5370856421, 8);
    expect(b.chargeCurrent).toBeCloseTo(0.7980339263, 8);
    expect(b.min).toBe(25.6);
    expect(b.max).toBe(33.6);
    expect(b.mass).toBe(0.72);
  });
});
describe("sizing behavior", () => {
  it("separates nominal override, coincident peak, and duty", () => {
    const row = {
      ...defaults.components[0],
      quantity: 2,
      nominal: 10,
      peak: 20,
      duty: 25,
      efficiency: 50,
    };
    expect(componentPower(row)).toEqual({
      device: 5,
      bus: 10,
      loss: 5,
      peak: 80,
    });
    expect(componentPower({ ...row, duty: 0 }).bus).toBe(0);
  });
  it("only active modes contribute and manual design loads bypass mission reserve", () => {
    const c = reference();
    expect(phaseLoads(c).sun).toBe(37);
    c.loads.source = "budget";
    c.components = c.components.filter((x) => x.subsystem === "Payload");
    expect(phaseLoads(c).sun).toBeGreaterThan(0);
    expect(phaseLoads(c).eclipse).toBe(0);
  });
  it("treats physical allowance as envelope only", () => {
    const c = reference(),
      before = solarSizing(c);
    c.solar.areaMargin = 40;
    const after = solarSizing(c);
    expect(after.eol).toBe(before.eol);
    expect(after.requiredCells).toBe(before.requiredCells);
    expect(after.reservedArea).toBeGreaterThan(before.reservedArea);
  });
  it("applies optional array and storage margins to separate requirements", () => {
    const c = reference(),
      s = solarSizing(c),
      b = batterySizing(c);
    c.solar.margin = 10;
    c.battery.margin = 20;
    expect(solarSizing(c).required).toBeCloseTo(s.required * 1.1);
    expect(batterySizing(c).required).toBeCloseTo(b.required * 1.2);
  });
  it("combines current and energy constraints in integer topology sizing", () => {
    const c = reference();
    c.battery.maxDischarge = 0.1;
    expect(batterySizing(c).parallel).toBe(17);
    c.battery.maxCharge = 0.01;
    expect(batterySizing(c).parallel).toBe(80);
  });
  it("handles zero eclipse, zero load, and zero-year life", () => {
    const c = reference();
    c.mission.eclipse = 0;
    c.loads.sun = 0;
    c.mission.lifetime = 0;
    expect(batterySizing(c).required).toBe(0);
    expect(solarSizing(c).required).toBe(0);
    expect(solarSizing(c).marginPct).toBeNull();
    expect(solarSizing(c).eol).toBe(solarSizing(c).bol);
  });
  it("uses electrical and density reference conditions consistently as irradiance changes", () => {
    const c = reference(),
      s = solarSizing(c);
    c.solar.irradiance /= 2;
    expect(solarSizing(c).eol).toBe(s.eol / 2);
    expect(solarSizing(c).eolDensity).toBe(s.eolDensity / 2);
  });
});
describe("instantaneous balance", () => {
  it("forces zero eclipse generation, with independent bus power and stored Wh", () => {
    const v = energyBalance(reference(), "eclipse", 90);
    expect(v.solar).toBe(0);
    expect(v.net).toBe(-37);
    expect(v.accepted).toBe(37);
    expect(v.stored).toBeCloseTo(145.152);
    expect(v.unserved).toBe(0);
  });
  it("enforces full SOC, discharge floor and missing current ratings", () => {
    const c = reference();
    expect(energyBalance(c, "sun", 100).accepted).toBe(0);
    expect(energyBalance(c, "eclipse", 80).unserved).toBe(37);
    c.battery.maxDischarge = null;
    expect(energyBalance(c, "eclipse", 90).accepted).toBeNull();
  });
  it("clips current in both directions and handles exact balance", () => {
    const c = reference();
    c.battery.maxDischarge = 0.1;
    c.battery.maxCharge = 0.1;
    expect(energyBalance(c, "eclipse", 90).accepted).toBeCloseTo(4.608);
    expect(energyBalance(c, "sun", 90).accepted).toBeCloseTo(6.4);
    c.loads.sun = (solarSizing(c).eol * c.solar.direct) / 100;
    expect(energyBalance(c, "sun", 90).direction).toBe("Balanced");
    expect(() => energyBalance(c, "sun", 101)).toThrow();
  });
});
describe("validation and transfer", () => {
  const invalid: [string, (c: Config) => void][] = [
    [
      "zero sunlight",
      (c) => {
        c.mission.sunlight = 0;
      },
    ],
    [
      "zero converter efficiency",
      (c) => {
        c.components[0].efficiency = 0;
      },
    ],
    [
      "out-of-range DoD",
      (c) => {
        c.battery.dod = 101;
      },
    ],
    [
      "negative count",
      (c) => {
        c.array.parallel = -2;
      },
    ],
    [
      "fractional count",
      (c) => {
        c.pack.series = 2.5;
      },
    ],
    [
      "non-finite",
      (c) => {
        c.mission.period = Infinity;
      },
    ],
    [
      "inverted cell limits",
      (c) => {
        c.battery.min = 9;
      },
    ],
    [
      "unknown mode",
      (c) => {
        c.loads.sunMode = "missing";
      },
    ],
    [
      "duplicate identifiers",
      (c) => {
        c.components.push(c.components[0]);
      },
    ],
    [
      "invalid peak",
      (c) => {
        c.components[0].peak = 0;
      },
    ],
  ];
  it.each(invalid)("rejects %s before calculating", (_, mutate) => {
    const c = reference();
    mutate(c);
    expect(configSchema.safeParse(c).success).toBe(false);
    expect(overall(validateDesign(c))).toBe("FAIL");
  });
  it("requires independently supplied hardware limits for a passing design", () => {
    const c = reference();
    expect(overall(validateDesign(c))).toBe("UNVERIFIED");
    Object.assign(c.solar, {
      hotVmp: 2.3,
      coldVoc: 3.4,
      converterMin: 30,
      converterMax: 60,
    });
    Object.assign(c.battery, { inputMin: 24, inputMax: 34 });
    expect(overall(validateDesign(c))).toBe("PASS");
    c.battery.inputMax = 30;
    expect(overall(validateDesign(c))).toBe("FAIL");
  });
  it("flags orbit, area, power, storage and rating inconsistencies", () => {
    const c = reference();
    c.mission.period = 90;
    c.mission.area = 0.01;
    c.array.parallel = 1;
    c.pack.parallel = 1;
    c.solar.efficiency = 10;
    const checks = validateDesign(c);
    for (const n of [
      "Orbital duration",
      "Available panel area",
      "Solar array power",
      "Battery capacity",
    ])
      expect(checks.find((x) => x.name === n)?.status).toBe("FAIL");
    expect(
      checks.find((x) => x.name === "Cell rating consistency")?.status,
    ).toBe("WARNING");
  });
  it("keeps a missing linked peak rating unverified while flagging known current violations", () => {
    const c = structuredClone(defaults);
    const discharge = () =>
      validateDesign(c).find((x) => x.name === "Discharge current")?.status;
    expect(discharge()).toBe("UNVERIFIED");
    c.battery.maxDischarge = 0.001;
    expect(discharge()).toBe("FAIL");
    c.battery.maxDischarge = 30;
    c.components.forEach((row) => {
      row.peak = row.voltage * row.current;
    });
    expect(discharge()).toBe("PASS");
  });
  it("preserves fractional inputs through JSON and publishes computed results in CSV", () => {
    const c = reference();
    c.mission.name = "=SUM(1,2)";
    c.solar.vmp = 2.654321;
    expect(configSchema.parse(JSON.parse(JSON.stringify(c)))).toEqual(c);
    const csv = reportCsv(c);
    expect(csv).toContain('"\'=SUM(1,2)"');
    expect(csv).toContain(String(solarSizing(c).eol));
  });
});
