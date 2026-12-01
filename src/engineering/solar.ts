import type { Config, Topology } from "../model/schema";
import { phaseLoads } from "./budget";
export function solarSizing(c: Config, selected: Topology = c.array) {
  const s = c.solar,
    m = c.mission,
    load = phaseLoads(c);
  const sunEnergy = (load.sun * m.sunlight) / 60,
    eclipseEnergy = (load.eclipse * m.eclipse) / 60;
  const directEnergy = sunEnergy / (s.direct / 100),
    rechargeEnergy = eclipseEnergy / (s.eclipsePath / 100);
  const required =
    ((directEnergy + rechargeEnergy) / (m.sunlight / 60)) *
    (1 + s.margin / 100);
  const area = s.cellArea / 10000,
    opticalDensity = (s.irradiance * s.efficiency) / 100;
  const derate = (Math.cos((s.incidence * Math.PI) / 180) * s.initial) / 100;
  const retention = (1 - s.degradation / 100) ** m.lifetime;
  const bolDensity = opticalDensity * derate,
    eolDensity = bolDensity * retention;
  const activeArea = required / eolDensity,
    requiredArea = (activeArea / (s.packing / 100)) * (1 + s.areaMargin / 100);
  const count = selected.series * selected.parallel,
    vmp = selected.series * s.vmp,
    voc = selected.series * s.voc;
  const imp = selected.parallel * s.imp,
    isc = selected.parallel * s.isc;
  const reference = vmp * imp,
    bol = reference * derate * (s.irradiance / 1367),
    eol = bol * retention;
  const requiredCells = Math.ceil(
    Math.max(activeArea / area, required / (eol / count)),
  );
  const panelArea = (count * area) / (s.packing / 100),
    reservedArea = panelArea * (1 + s.areaMargin / 100);
  return {
    sunEnergy,
    eclipseEnergy,
    directEnergy,
    rechargeEnergy,
    required,
    derate,
    retention,
    bolDensity,
    eolDensity,
    activeArea,
    requiredArea,
    requiredCells,
    count,
    vmp,
    voc,
    imp,
    isc,
    reference,
    bol,
    eol,
    panelArea,
    reservedArea,
    mass: (count * s.mass) / 1000,
    margin: eol - required,
    marginPct: required > 0 ? ((eol - required) / required) * 100 : null,
  };
}
