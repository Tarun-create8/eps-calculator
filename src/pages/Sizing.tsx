import { useMission } from "../state";
import { Panel, PageTitle, DataList, Calculation, fmt } from "../components/UI";
import {
  Parameters,
  solarCell,
  solarPath,
  solarHardware,
  batteryCell,
  batteryDesign,
  batteryHardware,
  missionTime,
  LoadControls,
  TopologyFields,
} from "../components/Parameters";
import { solarSizing } from "../engineering/solar";
import { batterySizing } from "../engineering/battery";
import { phaseLoads } from "../engineering/budget";
import { topologyName } from "../model/schema";
import { CellLayout } from "../components/CellLayout";
export function Solar() {
  const { c } = useMission(),
    s = solarSizing(c),
    l = phaseLoads(c),
    m = c.mission,
    a = c.solar;
  return (
    <>
      <PageTitle
        title="Solar array sizing"
        description="Size the collecting area and evaluate a selected series–parallel array at end of life."
      />
      <div className="sizing-grid">
        <div className="stack">
          <Panel title="Phase loads">
            <LoadControls />
          </Panel>
          <Panel
            title="Solar cell reference data"
            subtitle="Electrical ratings use a 1,367 W/m² reference irradiance."
          >
            <Parameters group="solar" fields={solarCell} />
          </Panel>
          <Panel title="Derating and design assumptions">
            <Parameters group="solar" fields={solarPath} />
            <Parameters group="mission" fields={[missionTime[3]]} />
          </Panel>
          <Panel title="Selected array">
            <TopologyFields which="array" />
            <CellLayout layout={c.array} />
          </Panel>
          <Panel
            title="Temperature-qualified voltage limits"
            subtitle="Enter cell voltages verified at the mission temperature extremes and the converter input limits."
          >
            <Parameters group="solar" fields={solarHardware} />
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Sizing requirement" className="result-panel">
            <div className="result-main">
              {fmt(s.required)} <small>W</small>
              <p>Required array output at EOL</p>
            </div>
            <DataList
              rows={[
                ["Sunlight load energy", fmt(s.sunEnergy) + " Wh"],
                ["Eclipse load energy", fmt(s.eclipseEnergy) + " Wh"],
                ["BOL power density", fmt(s.bolDensity) + " W/m²"],
                ["EOL power density", fmt(s.eolDensity) + " W/m²"],
                ["Active cell area", fmt(s.activeArea, 4) + " m²"],
                ["Required area incl. reserve", fmt(s.requiredArea, 4) + " m²"],
                ["Minimum cell count", fmt(s.requiredCells, 0)],
              ]}
            />
            <Calculation>
              <p>
                Eₛ = {fmt(l.sun)} W × {m.sunlight}/60 h = {fmt(s.sunEnergy)} Wh.
                Eₑ = {fmt(l.eclipse)} W × {m.eclipse}/60 h ={" "}
                {fmt(s.eclipseEnergy)} Wh.
              </p>
              <p>
                P = (Eₛ / ηdirect + Eₑ / ηeclipse) / tₛ × (1 + margin) = (
                {fmt(s.directEnergy)} + {fmt(s.rechargeEnergy)}) /{" "}
                {fmt(m.sunlight / 60, 4)} × {fmt(1 + a.margin / 100)} ={" "}
                {fmt(s.required)} W.
              </p>
              <p>
                ρBOL = {a.irradiance} × {a.efficiency / 100} × cos({a.incidence}
                °) × {a.initial / 100} = {fmt(s.bolDensity)} W/m². ρEOL = ρBOL ×
                (1 − {a.degradation / 100})^{m.lifetime} = {fmt(s.eolDensity)}{" "}
                W/m².
              </p>
              <p>
                Active area = {fmt(s.required)} / {fmt(s.eolDensity)} ={" "}
                {fmt(s.activeArea, 4)} m². Envelope = area / {a.packing / 100} ×{" "}
                {1 + a.areaMargin / 100} = {fmt(s.requiredArea, 4)} m².
              </p>
              <p>
                Minimum cells = ceil(max(optical area / cell area, required
                watts / EOL watts per cell)) = {fmt(s.requiredCells, 0)}.
              </p>
            </Calculation>
          </Panel>
          <Panel title={topologyName(c.array) + " array performance"}>
            <DataList
              rows={[
                ["Installed cells", String(s.count)],
                ["Array Vmp / Voc", fmt(s.vmp) + " / " + fmt(s.voc) + " V"],
                ["Array Imp / Isc", fmt(s.imp) + " / " + fmt(s.isc) + " A"],
                ["Reference power", fmt(s.reference) + " W"],
                ["BOL / EOL output", fmt(s.bol) + " / " + fmt(s.eol) + " W"],
                ["Physical panel area", fmt(s.panelArea, 4) + " m²"],
                ["Area including reserve", fmt(s.reservedArea, 4) + " m²"],
                ["Cell-only mass", fmt(s.mass, 4) + " kg"],
                [
                  "EOL power margin",
                  fmt(s.margin) + " W (" + fmt(s.marginPct) + "%)",
                ],
              ]}
            />
            <Calculation>
              <p>
                Pᵣ = {s.count} × {a.vmp} V × {a.imp} A = {fmt(s.reference)} W.
              </p>
              <p>
                Pᴇᴏʟ = {fmt(s.reference)} × ({a.irradiance}/1367) ×{" "}
                {fmt(s.derate, 5)} × {fmt(s.retention, 5)} = {fmt(s.eol)} W.
              </p>
              <p>
                Panel footprint = {s.count} × {a.cellArea} / 10,000 /{" "}
                {a.packing / 100} = {fmt(s.panelArea, 4)} m².
              </p>
            </Calculation>
          </Panel>
        </div>
      </div>
    </>
  );
}
export function Battery() {
  const { c } = useMission(),
    b = batterySizing(c),
    p = c.battery,
    m = c.mission,
    l = phaseLoads(c);
  return (
    <>
      <PageTitle
        title="Battery sizing"
        description="Evaluate eclipse storage, recharge demand, and the selected pack’s electrical limits."
      />
      <div className="sizing-grid">
        <div className="stack">
          <Panel title="Eclipse load and duration">
            <LoadControls />
            <Parameters group="mission" fields={[missionTime[2]]} />
          </Panel>
          <Panel title="Cell specification">
            <Parameters group="battery" fields={batteryCell} />
          </Panel>
          <Panel title="Energy and life assumptions">
            <Parameters group="battery" fields={batteryDesign} />
          </Panel>
          <Panel title="Selected battery pack">
            <TopologyFields which="pack" />
          </Panel>
          <Panel
            title="Battery interface voltage window"
            subtitle="Use the permitted input limits of the connected power electronics."
          >
            <Parameters group="battery" fields={batteryHardware} />
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Storage requirement" className="result-panel">
            <div className="result-main">
              {fmt(b.required)} <small>Wh</small>
              <p>Required nominal battery energy</p>
            </div>
            <DataList
              rows={[
                ["Eclipse bus energy", fmt(b.energy) + " Wh"],
                ["Withdrawn battery energy", fmt(b.withdrawn) + " Wh"],
                ["Equivalent capacity at bus voltage", fmt(b.capacity) + " Ah"],
                ["Calculated topology", b.series + "S" + b.parallel + "P"],
              ]}
            />
            <Calculation>
              <p>
                Eclipse energy = {fmt(l.eclipse)} W × {m.eclipse}/60 h ={" "}
                {fmt(b.energy)} Wh.
              </p>
              <p>
                Nominal Wh = {fmt(b.energy)} × {1 + p.margin / 100} / (
                {p.discharge / 100} × {p.dod / 100} × {p.retention / 100}) ={" "}
                {fmt(b.required)} Wh.
              </p>
              <p>
                Bus-equivalent capacity = {fmt(b.required)} Wh / {m.bus} V ={" "}
                {fmt(b.capacity)} Ah.
              </p>
              <p>
                Series = ceil({m.bus} / {p.nominal}) = {b.series}. Strings cover
                the largest of the energy and known current requirements,
                rounded up to {b.parallel}.
              </p>
            </Calculation>
          </Panel>
          <Panel title={topologyName(c.pack) + " pack performance"}>
            <DataList
              rows={[
                ["Total cells", String(b.count)],
                ["Nominal pack voltage", fmt(b.voltage) + " V"],
                [
                  "Operating voltage range",
                  fmt(b.min) + " – " + fmt(b.max) + " V",
                ],
                ["Nominal pack capacity", fmt(b.packAh) + " Ah"],
                ["Selected nominal energy", fmt(b.selectedEnergy) + " Wh"],
                ["Usable EOL bus energy", fmt(b.usable) + " Wh"],
                [
                  "Average / peak discharge",
                  fmt(b.dischargeCurrent) + " / " + fmt(b.peakCurrent) + " A",
                ],
                ["Required average charge input", fmt(b.chargePower) + " W"],
                ["Average pack charge current", fmt(b.chargeCurrent) + " A"],
                ["Cell-only mass", fmt(b.mass, 3) + " kg"],
              ]}
            />
            <Calculation>
              <p>
                Nominal energy = {c.pack.series} × {p.nominal} V ×{" "}
                {c.pack.parallel} × {p.capacity} Ah = {fmt(b.selectedEnergy)}{" "}
                Wh.
              </p>
              <p>
                Usable energy = {fmt(b.selectedEnergy)} × {p.retention / 100} ×{" "}
                {p.dod / 100} × {p.discharge / 100} = {fmt(b.usable)} Wh at the
                load.
              </p>
              <p>
                Discharge current = {fmt(l.eclipse)} / ({fmt(b.min)} ×{" "}
                {p.discharge / 100}) = {fmt(b.dischargeCurrent)} A. Recharge
                input = {fmt(b.withdrawn)} / {p.charge / 100} /{" "}
                {fmt(m.sunlight / 60, 4)} = {fmt(b.chargePower)} W.
              </p>
            </Calculation>
          </Panel>
        </div>
      </div>
    </>
  );
}
