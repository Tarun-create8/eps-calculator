import { BookOpen, Download } from "lucide-react";
import { Panel, PageTitle } from "../components/UI";
import audit from "../../docs/workbook-audit.md?url";
export function About() {
  return (
    <>
      <PageTitle
        title="Calculation methodology"
        description="Engineering basis, reference cases, and limits of the Version 1.0 model."
      />
      <Panel title="EPS Calculator" icon={BookOpen}>
        <p>
          This client-side workbench supports preliminary electrical power
          subsystem sizing for small satellites. It is not a flight-qualified
          EPS design system. The example spacecraft and component inventory are
          synthetic.
        </p>
      </Panel>
      <div className="two-cols">
        <Panel title="Load model">
          <p>
            Per-unit power uses entered nominal watts or voltage × current.
            Active mode loads scale by quantity and duty cycle. Divide by
            conversion efficiency to recover the bus demand, then apply the
            mission reserve once. Peak demand assumes concurrent operation.
          </p>
        </Panel>
        <Panel title="Solar generation">
          <p>
            The sunlit array supports direct loads and replenishes eclipse
            energy. Direct and lumped eclipse path efficiencies are independent.
            Density uses irradiance × cell efficiency. Selected hardware uses
            Vmp × Imp at 1,367 W/m², scaled linearly with irradiance. Both use
            the same incidence, initial loss and compounded annual degradation
            factors.
          </p>
        </Panel>
        <Panel title="Battery capacity">
          <p>
            Nominal storage accounts for discharge loss, allowable depth of
            discharge, EOL retention and battery reserve. Screen current at
            minimum pack voltage on discharge and nominal pack voltage during
            average recharge. Charging efficiency is upstream of the cells.
          </p>
        </Panel>
        <Panel title="Model limits">
          <p>
            The orbit has two constant-power phases. The balance view is
            instantaneous and accepts a user-selected state of charge. Thermal
            transients, cell balancing, voltage sag, charging taper, shading and
            time-dependent SOC require further analysis. Cell-only masses
            exclude structure, electronics and harness.
          </p>
        </Panel>
      </div>
      <Panel title="Reference workbook review">
        <p>
          The audit traces repeated power reserve, mismatched rail units,
          shifted string references, inconsistent incidence factors, and omitted
          degradation. It includes independent calculations for a 37 W load,
          99-minute orbit, 16S5P solar array and 8S2P battery.
        </p>
        <div className="actions">
          <a className="btn" href={audit} download="workbook-audit.md">
            <Download />
            Download workbook audit
          </a>
          <a
            className="text-btn"
            href="https://www.nasa.gov/smallsat-institute/sst-soa/power-subsystems/"
            target="_blank"
            rel="noreferrer"
          >
            NASA Small Spacecraft Technology · Power
          </a>
        </div>
      </Panel>
    </>
  );
}
