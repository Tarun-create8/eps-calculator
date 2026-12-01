import { z } from "zod";

const value = z.number().finite().min(0).max(1e8);
const positive = value.min(0.000001);
const percent = value.max(100);
const efficiency = percent.min(0.000001);
const count = z.number().int().min(1).max(10000);
const name = z.string().trim().min(1).max(96);
const optionalVoltage = positive.nullable();
export const topologySchema = z.object({ series: count, parallel: count });
export const componentSchema = z.object({
  id: name,
  name,
  subsystem: name,
  modes: z.array(name).min(1).max(32),
  quantity: count,
  voltage: positive,
  current: value,
  nominal: value.nullable(),
  peak: value.nullable(),
  duty: percent,
  efficiency,
});
export const configSchema = z
  .object({
    version: z.literal(1),
    mission: z.object({
      name,
      satellite: name,
      period: positive,
      sunlight: positive,
      eclipse: value,
      lifetime: value.max(100),
      bus: positive,
      margin: percent,
      area: positive,
    }),
    modes: z.array(name).min(1).max(32),
    components: z.array(componentSchema).max(500),
    loads: z.object({
      source: z.enum(["budget", "manual"]),
      sunMode: name,
      eclipseMode: name,
      sun: value,
      eclipse: value,
    }),
    solar: z.object({
      irradiance: positive,
      efficiency,
      vmp: positive,
      voc: positive,
      imp: positive,
      isc: positive,
      cellArea: positive,
      mass: positive,
      incidence: value.max(89.999),
      initial: efficiency,
      degradation: percent.max(99),
      packing: efficiency,
      direct: efficiency,
      eclipsePath: efficiency,
      margin: percent,
      areaMargin: percent,
      hotVmp: optionalVoltage,
      coldVoc: optionalVoltage,
      converterMin: optionalVoltage,
      converterMax: optionalVoltage,
    }),
    battery: z.object({
      discharge: efficiency,
      charge: efficiency,
      dod: efficiency,
      retention: efficiency,
      nominal: positive,
      min: positive,
      max: positive,
      capacity: positive,
      maxCharge: optionalVoltage,
      maxDischarge: optionalVoltage,
      mass: positive,
      margin: percent,
      inputMin: optionalVoltage,
      inputMax: optionalVoltage,
    }),
    array: topologySchema,
    pack: topologySchema,
    arrayCandidates: z.array(topologySchema).max(32),
    packCandidates: z.array(topologySchema).max(32),
  })
  .superRefine((c, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (
      new Set(c.modes).size !== c.modes.length ||
      new Set(c.components.map((r) => r.id)).size !== c.components.length
    )
      issue("Modes and component identifiers must be unique.");
    if (
      ![
        c.loads.sunMode,
        c.loads.eclipseMode,
        ...c.components.flatMap((r) => r.modes),
      ].every((m) => c.modes.includes(m))
    )
      issue("A selected operating mode is missing.");
    if (c.solar.voc < c.solar.vmp || c.solar.isc < c.solar.imp)
      issue("Voc and Isc must meet or exceed Vmp and Imp.");
    if (c.battery.min > c.battery.nominal || c.battery.max < c.battery.nominal)
      issue("Nominal cell voltage must lie within its minimum and maximum.");
    for (const [low, high] of [
      [c.solar.converterMin, c.solar.converterMax],
      [c.battery.inputMin, c.battery.inputMax],
      [c.solar.hotVmp, c.solar.coldVoc],
    ]) {
      if (low !== null && high !== null && low > high)
        issue("Voltage limits must be in ascending order.");
    }
    for (const candidates of [c.arrayCandidates, c.packCandidates]) {
      const labels = candidates.map((t) => t.series + "S" + t.parallel + "P");
      if (new Set(labels).size !== labels.length)
        issue("Comparison candidates must be unique.");
    }
    for (const row of c.components) {
      if (new Set(row.modes).size !== row.modes.length)
        issue("A component operating mode is duplicated.");
      if (
        row.peak !== null &&
        row.peak < (row.nominal ?? row.voltage * row.current)
      )
        issue("Peak power must equal or exceed nominal component power.");
    }
  });
export type Config = z.infer<typeof configSchema>;
export type Component = z.infer<typeof componentSchema>;
export type Topology = z.infer<typeof topologySchema>;
export const topologyName = (t: Topology) => t.series + "S" + t.parallel + "P";
