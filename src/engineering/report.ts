import { type Config, topologyName } from "../model/schema";
import { phaseLoads, modeBudget } from "./budget";
import { solarSizing } from "./solar";
import { batterySizing } from "./battery";
import { energyBalance } from "./balance";
import { validateDesign } from "./validation";
type Row = [string, string, string | number | null, string];
export function reportRows(c: Config): Row[] {
  const s = solarSizing(c),
    b = batterySizing(c),
    l = phaseLoads(c),
    m = c.mission;
  const rows: Row[] = [
    ["Mission", "Name", m.name, ""],
    ["Mission", "Satellite", m.satellite, ""],
    ["Mission", "Load source", c.loads.source, ""],
    ["Mission", "Sunlight operating mode", c.loads.sunMode, ""],
    ["Mission", "Eclipse operating mode", c.loads.eclipseMode, ""],
    ["Mission", "Orbit", m.period, "min"],
    ["Mission", "Sunlight", m.sunlight, "min"],
    ["Mission", "Eclipse", m.eclipse, "min"],
    ["Mission", "Lifetime", m.lifetime, "yr"],
    ["Mission", "Bus voltage", m.bus, "V"],
    ["Mission", "Available area", m.area, "m²"],
    ["Mission", "Power margin", m.margin, "%"],
    ["Loads", "Sunlight design load", l.sun, "W"],
    ["Loads", "Eclipse design load", l.eclipse, "W"],
  ];
  function add(section: string, values: [string, number | null, string][]) {
    for (const [label, v, unit] of values) rows.push([section, label, v, unit]);
  }
  add("Solar assumptions", [
    ["Reference AM0 irradiance", c.solar.irradiance, "W/m²"],
    ["Cell efficiency", c.solar.efficiency, "%"],
    ["Initial derating", c.solar.initial, "% retained"],
    ["Annual degradation", c.solar.degradation, "%/yr"],
    ["Incidence", c.solar.incidence, "degrees"],
    ["Packing factor", c.solar.packing, "%"],
    ["Direct path efficiency", c.solar.direct, "%"],
    ["Eclipse path efficiency", c.solar.eclipsePath, "%"],
    ["Array power margin", c.solar.margin, "%"],
    ["Area reserve", c.solar.areaMargin, "%"],
    ["Cell Vmp", c.solar.vmp, "V"],
    ["Cell Voc", c.solar.voc, "V"],
    ["Cell Imp", c.solar.imp, "A"],
    ["Cell Isc", c.solar.isc, "A"],
    ["Active cell area", c.solar.cellArea, "cm²"],
    ["Cell mass", c.solar.mass, "g"],
    ["Hot cell Vmp", c.solar.hotVmp, "V"],
    ["Cold cell Voc", c.solar.coldVoc, "V"],
    ["Converter minimum", c.solar.converterMin, "V"],
    ["Converter maximum", c.solar.converterMax, "V"],
  ]);
  add("Battery assumptions", [
    ["Charge efficiency", c.battery.charge, "%"],
    ["Discharge efficiency", c.battery.discharge, "%"],
    ["Allowable depth of discharge", c.battery.dod, "%"],
    ["EOL retention", c.battery.retention, "%"],
    ["Sizing margin", c.battery.margin, "%"],
    ["Cell minimum", c.battery.min, "V"],
    ["Cell nominal", c.battery.nominal, "V"],
    ["Cell maximum", c.battery.max, "V"],
    ["Cell capacity", c.battery.capacity, "Ah"],
    ["Cell charge limit", c.battery.maxCharge, "A"],
    ["Cell discharge limit", c.battery.maxDischarge, "A"],
    ["Cell mass", c.battery.mass, "g"],
    ["Interface minimum", c.battery.inputMin, "V"],
    ["Interface maximum", c.battery.inputMax, "V"],
  ]);
  add("Solar requirement", [
    ["Sunlight load energy", s.sunEnergy, "Wh"],
    ["Eclipse load energy", s.eclipseEnergy, "Wh"],
    ["Direct path array energy", s.directEnergy, "Wh"],
    ["Eclipse path array energy", s.rechargeEnergy, "Wh"],
    ["Required power", s.required, "W"],
    ["BOL density", s.bolDensity, "W/m²"],
    ["EOL density", s.eolDensity, "W/m²"],
    ["Active area", s.activeArea, "m²"],
    ["Reserved sizing area", s.requiredArea, "m²"],
    ["Minimum cells", s.requiredCells, "cells"],
  ]);
  add("Selected array " + topologyName(c.array), [
    ["Cell count", s.count, "cells"],
    ["Vmp", s.vmp, "V"],
    ["Voc", s.voc, "V"],
    ["Imp", s.imp, "A"],
    ["Isc", s.isc, "A"],
    ["Reference power", s.reference, "W"],
    ["BOL generation", s.bol, "W"],
    ["EOL generation", s.eol, "W"],
    ["Panel area", s.panelArea, "m²"],
    ["Reserved area", s.reservedArea, "m²"],
    ["Cell mass", s.mass, "kg"],
    ["Power margin", s.margin, "W"],
    ["Relative power margin", s.marginPct, "%"],
  ]);
  add("Battery requirement", [
    ["Withdrawn energy", b.withdrawn, "Wh"],
    ["Nominal energy required", b.required, "Wh"],
    ["Bus equivalent capacity", b.capacity, "Ah"],
    ["Calculated series", b.series, "cells"],
    ["Calculated parallel", b.parallel, "strings"],
  ]);
  add("Selected pack " + topologyName(c.pack), [
    ["Cell count", b.count, "cells"],
    ["Voltage minimum", b.min, "V"],
    ["Nominal voltage", b.voltage, "V"],
    ["Voltage maximum", b.max, "V"],
    ["Nominal capacity", b.packAh, "Ah"],
    ["Nominal energy", b.selectedEnergy, "Wh"],
    ["EOL stored capacity", b.eolEnergy, "Wh"],
    ["Usable EOL load energy", b.usable, "Wh"],
    ["Average discharge", b.dischargeCurrent, "A"],
    ["Peak discharge", b.peakCurrent, "A"],
    ["Average charge input power", b.chargePower, "W"],
    ["Average charge current", b.chargeCurrent, "A"],
    ["Cell mass", b.mass, "kg"],
  ]);
  for (const mode of c.modes) {
    const v = modeBudget(c, mode);
    add("Mode " + mode, [
      ["Average bus", v.bus, "W"],
      ["Converter loss", v.loss, "W"],
      ["Design load", v.design, "W"],
      ["Design peak", v.peak, "W"],
    ]);
    for (const r of v.rows) add("Component in " + mode, [[r.name, r.bus, "W"]]);
  }
  for (const phase of ["sun", "eclipse"] as const) {
    const v = energyBalance(c, phase, 100);
    add("Power flow " + phase, [
      ["Available solar bus power", v.solar, "W"],
      ["Design load", v.load, "W"],
      ["Net bus power", v.net, "W"],
    ]);
  }
  for (const t of c.arrayCandidates) {
    const v = solarSizing(c, t);
    add("Array candidate " + topologyName(t), [
      ["EOL generation", v.eol, "W"],
      ["Power margin", v.margin, "W"],
      ["Reserved area", v.reservedArea, "m²"],
    ]);
  }
  for (const t of c.packCandidates) {
    const v = batterySizing(c, t);
    add("Pack candidate " + topologyName(t), [
      ["Nominal energy", v.selectedEnergy, "Wh"],
      ["Usable EOL energy", v.usable, "Wh"],
      ["Capacity margin", v.margin, "Wh"],
    ]);
  }
  for (const v of validateDesign(c))
    rows.push(["Validation", v.name, v.status, v.detail]);
  return rows;
}
export function reportCsv(c: Config) {
  function quote(v: string | number | null) {
    let cell = v === null ? "undefined" : String(v);
    if (typeof v === "string" && /^\s*[=+@\-\t\r]/.test(v)) cell = "'" + cell;
    return '"' + cell.replaceAll('"', '""') + '"';
  }
  return (
    "\uFEFF" +
    [
      ["Section", "Parameter", "Value", "Unit or check description"],
      ...reportRows(c),
    ]
      .map((r) => r.map(quote).join(","))
      .join("\r\n")
  );
}
