import { useMission } from "../state";
import { Badge, PageTitle, Panel } from "../components/UI";
import {
  overall,
  validateDesign,
  type Status,
} from "../engineering/validation";
import { useState } from "react";
export function Validation() {
  const { c } = useMission(),
    checks = validateDesign(c),
    [filter, setFilter] = useState("All");
  return (
    <>
      <PageTitle
        title="Design validation"
        description="Review the current design against orbital, power, energy, and hardware constraints."
        action={<Badge status={overall(checks)} />}
      />
      <div className="readouts">
        {(["PASS", "FAIL", "WARNING", "UNVERIFIED"] as Status[]).map((s) => (
          <div key={s}>
            <Badge status={s} />
            <strong>{checks.filter((x) => x.status === s).length}</strong>
          </div>
        ))}
      </div>
      <Panel
        title="Engineering checks"
        action={
          <select
            aria-label="Filter engineering checks"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All", "PASS", "FAIL", "WARNING", "UNVERIFIED"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        }
      >
        <div className="validation-list">
          {checks
            .filter((x) => filter === "All" || x.status === filter)
            .map((x) => (
              <div key={x.name}>
                <section>
                  <h3>{x.name}</h3>
                  <p>{x.detail}</p>
                </section>
                <Badge status={x.status} />
              </div>
            ))}
          {checks.every((x) => filter !== "All" && x.status !== filter) && (
            <p>No checks with this status.</p>
          )}
        </div>
      </Panel>
    </>
  );
}
