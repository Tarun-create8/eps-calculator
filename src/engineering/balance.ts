import type { Config } from "../model/schema";
import { phaseLoads } from "./budget";
import { solarSizing } from "./solar";
import { batterySizing } from "./battery";
export function energyBalance(
  c: Config,
  phase: "sun" | "eclipse",
  soc: number,
) {
  if (!Number.isFinite(soc) || soc < 0 || soc > 100)
    throw new RangeError("State of charge must be between 0 and 100%.");
  const b = c.battery,
    pack = batterySizing(c);
  const solar =
      phase === "sun" ? (solarSizing(c).eol * c.solar.direct) / 100 : 0,
    load = phaseLoads(c)[phase];
  const net = solar - load;
  const stored = (pack.eolEnergy * soc) / 100,
    available = Math.max(0, stored - pack.eolEnergy * (1 - b.dod / 100));
  const charging = net > 0,
    limit = charging ? b.maxCharge : b.maxDischarge;
  const stateAllows = charging ? soc < 100 : available > 1e-10;
  const busLimit =
    limit === null
      ? null
      : limit *
        c.pack.parallel *
        (charging
          ? pack.voltage / (b.charge / 100)
          : (pack.min * b.discharge) / 100);
  const accepted =
    !stateAllows || Math.abs(net) < 1e-10
      ? 0
      : busLimit === null
        ? null
        : Math.min(Math.abs(net), busLimit);
  return {
    solar,
    load,
    net,
    stored,
    available,
    accepted,
    unserved: accepted === null ? null : Math.max(0, -net - accepted),
    direction:
      Math.abs(net) < 1e-10
        ? "Balanced"
        : charging
          ? "Charge surplus"
          : "Discharge required",
  };
}
