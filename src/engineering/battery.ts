import type { Config, Topology } from "../model/schema";
import { phaseLoads } from "./budget";
export function batterySizing(c: Config, selected: Topology = c.pack) {
  const b = c.battery,
    m = c.mission,
    load = phaseLoads(c);
  const energy = (load.eclipse * m.eclipse) / 60,
    withdrawn = energy / (b.discharge / 100);
  const required =
    (withdrawn / (b.dod / 100) / (b.retention / 100)) * (1 + b.margin / 100);
  const capacity = required / m.bus,
    series = Math.max(1, Math.ceil(m.bus / b.nominal));
  const energyStrings = required / (series * b.nominal * b.capacity);
  const dischargeStrings =
    b.maxDischarge === null
      ? 0
      : load.eclipsePeak /
        (b.discharge / 100) /
        (series * b.min) /
        b.maxDischarge;
  const chargeStrings =
    b.maxCharge === null
      ? 0
      : withdrawn / (m.sunlight / 60) / (series * b.nominal) / b.maxCharge;
  const parallel = Math.max(
    1,
    Math.ceil(Math.max(energyStrings, dischargeStrings, chargeStrings)),
  );
  const count = selected.series * selected.parallel,
    voltage = selected.series * b.nominal,
    min = selected.series * b.min,
    max = selected.series * b.max;
  const packAh = b.capacity * selected.parallel,
    selectedEnergy = voltage * packAh,
    eolEnergy = (selectedEnergy * b.retention) / 100;
  const usable = (((eolEnergy * b.dod) / 100) * b.discharge) / 100,
    dischargeCurrent = load.eclipse / (b.discharge / 100) / min;
  const peakCurrent = load.eclipsePeak / (b.discharge / 100) / min;
  const chargePower = withdrawn / (b.charge / 100) / (m.sunlight / 60),
    chargeCurrent = (chargePower * (b.charge / 100)) / voltage;
  return {
    energy,
    withdrawn,
    required,
    capacity,
    series,
    parallel,
    count,
    voltage,
    min,
    max,
    packAh,
    selectedEnergy,
    eolEnergy,
    usable,
    dischargeCurrent,
    peakCurrent,
    chargePower,
    chargeCurrent,
    mass: (count * b.mass) / 1000,
    margin: selectedEnergy - required,
  };
}
