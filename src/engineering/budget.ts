import type { Config, Component } from "../model/schema";
export function componentPower(c: Component) {
  const nominal = c.nominal ?? c.voltage * c.current;
  const device = (nominal * c.quantity * c.duty) / 100;
  const bus = device / (c.efficiency / 100);
  return {
    device,
    bus,
    loss: bus - device,
    peak:
      c.duty === 0
        ? 0
        : ((c.peak ?? nominal) * c.quantity) / (c.efficiency / 100),
  };
}
export function modeBudget(config: Config, mode: string) {
  const rows = config.components
    .filter((c) => c.modes.includes(mode))
    .map((c) => ({ ...c, ...componentPower(c) }));
  const bus = rows.reduce((v, r) => v + r.bus, 0);
  return {
    rows,
    bus,
    loss: rows.reduce((v, r) => v + r.loss, 0),
    design: bus * (1 + config.mission.margin / 100),
    peak:
      rows.reduce((v, r) => v + r.peak, 0) * (1 + config.mission.margin / 100),
  };
}
export function phaseLoads(c: Config) {
  const linked = c.loads.source === "budget";
  const sun = modeBudget(c, c.loads.sunMode),
    eclipse = modeBudget(c, c.loads.eclipseMode);
  return {
    sun: linked ? sun.design : c.loads.sun,
    eclipse: linked ? eclipse.design : c.loads.eclipse,
    eclipsePeak: linked ? eclipse.peak : c.loads.eclipse,
  };
}
