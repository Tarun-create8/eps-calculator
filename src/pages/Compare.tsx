import { useState } from "react";
import { Plus, Check, Trash2 } from "lucide-react";
import { useMission } from "../state";
import { PageTitle, Panel, fmt, Field, Badge } from "../components/UI";
import { topologyName, type Topology } from "../model/schema";
import { solarSizing } from "../engineering/solar";
import { batterySizing } from "../engineering/battery";
import { overall, validateDesign } from "../engineering/validation";
export function Compare() {
  const { c, update, setNotice } = useMission(),
    [kind, setKind] = useState<"array" | "pack">("array"),
    [candidate, setCandidate] = useState<Topology>({ series: 16, parallel: 5 });
  const solar = kind === "array",
    key = solar ? "arrayCandidates" : "packCandidates",
    candidates = c[key],
    existing = candidates.some(
      (t) => topologyName(t) === topologyName(candidate),
    );
  return (
    <>
      <PageTitle
        title="Configuration comparison"
        description="Screen candidate topologies against the same mission loads and hardware limits."
      />
      <div className="segment">
        {(["array", "pack"] as const).map((k) => (
          <button
            key={k}
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              setCandidate(c[k]);
            }}
          >
            {k === "array" ? "Solar arrays" : "Battery packs"}
          </button>
        ))}
      </div>
      <Panel
        title={solar ? "Solar array candidates" : "Battery pack candidates"}
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Topology",
                  ...(solar
                    ? [
                        "EOL power",
                        "Power margin",
                        "Area + reserve",
                        "Area check",
                      ]
                    : [
                        "Nominal energy",
                        "Usable EOL",
                        "Voltage range",
                        "Capacity check",
                      ]),
                  "Hardware review",
                  "Selection",
                  "",
                ].map((x, i) => (
                  <th key={i}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {candidates.map((t, i) => {
                const s = solarSizing(c, t),
                  b = batterySizing(c, t),
                  label = topologyName(t),
                  selected = label === topologyName(c[kind]);
                const checks = validateDesign({ ...c, [kind]: t }).filter((x) =>
                  (solar
                    ? ["Solar converter voltage"]
                    : [
                        "Battery voltage window",
                        "Charge current",
                        "Discharge current",
                      ]
                  ).includes(x.name),
                );
                return (
                  <tr key={label}>
                    <td>
                      <b>{label}</b>
                    </td>
                    {(solar
                      ? [
                          fmt(s.eol) + " W",
                          fmt(s.margin) + " W",
                          fmt(s.reservedArea, 3) + " m²",
                        ]
                      : [
                          fmt(b.selectedEnergy) + " Wh",
                          fmt(b.usable) + " Wh",
                          fmt(b.min) + "–" + fmt(b.max) + " V",
                        ]
                    ).map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                    <td>
                      <Badge
                        status={
                          (
                            solar
                              ? s.reservedArea <= c.mission.area
                              : b.margin >= 0
                          )
                            ? "PASS"
                            : "FAIL"
                        }
                      />
                    </td>
                    <td>
                      <Badge status={overall(checks)} />
                    </td>
                    <td>
                      <button
                        className={"btn " + (selected ? "chosen" : "")}
                        disabled={selected}
                        onClick={() => update(kind, t)}
                      >
                        {selected ? (
                          <>
                            <Check />
                            Selected
                          </>
                        ) : (
                          "Use candidate"
                        )}
                      </button>
                    </td>
                    <td>
                      <button
                        className="icon-btn"
                        aria-label={"Remove " + label + " comparison"}
                        onClick={() =>
                          update(
                            key,
                            candidates.filter((_, idx) => i !== idx),
                          )
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!candidates.length && (
          <p>Add a topology to begin comparing configurations.</p>
        )}
      </Panel>
      <Panel title="Add a candidate">
        <div className="fields">
          <Field
            label="Cells in series"
            value={candidate.series}
            unit="S"
            integer
            min={1}
            max={10000}
            change={(v) => setCandidate({ ...candidate, series: v! })}
          />
          <Field
            label="Parallel strings"
            value={candidate.parallel}
            unit="P"
            integer
            min={1}
            max={10000}
            change={(v) => setCandidate({ ...candidate, parallel: v! })}
          />
        </div>
        <button
          className="btn"
          disabled={existing}
          onClick={() => {
            if (update(key, [...candidates, candidate]))
              setNotice("Candidate added.");
          }}
        >
          <Plus />
          {existing ? "Already in comparison" : "Add candidate"}
        </button>
      </Panel>
    </>
  );
}
