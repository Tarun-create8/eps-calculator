import { useState } from "react";
import { Plus, Trash2, Pencil, Save } from "lucide-react";
import { useMission } from "../state";
import type { Component } from "../model/schema";
import { componentSchema } from "../model/schema";
import { modeBudget, componentPower } from "../engineering/budget";
import { PageTitle, Panel, fmt, Field, Calculation } from "../components/UI";
const subsystems = [
  "ADCS",
  "OBC",
  "C&DH",
  "Communication",
  "Payload",
  "EPS",
  "GNSS",
];
export function Budget() {
  const { c, update, setNotice } = useMission(),
    [mode, setMode] = useState(c.loads.sunMode),
    [modeName, setModeName] = useState(""),
    [editing, setEditing] = useState<Component | null>(null);
  const budget = modeBudget(c, mode);
  function edit<K extends keyof Component>(key: K, v: Component[K]) {
    setEditing((row) => (row ? { ...row, [key]: v } : row));
    return true;
  }
  function create() {
    setEditing({
      id: crypto.randomUUID(),
      name: "New component",
      subsystem: "ADCS",
      modes: [mode],
      quantity: 1,
      current: 0.1,
      voltage: 5,
      nominal: null,
      peak: null,
      duty: 100,
      efficiency: 90,
    });
  }
  function submit() {
    if (!editing) return;
    const row = componentSchema.safeParse(editing);
    if (!row.success) {
      setNotice(
        "Enter a component name, subsystem, and at least one operating mode.",
      );
      return;
    }
    const next = c.components.some((x) => x.id === editing.id)
      ? c.components.map((x) => (x.id === editing.id ? editing : x))
      : [...c.components, editing];
    if (update("components", next)) setEditing(null);
  }
  return (
    <>
      <PageTitle
        title="Power budget"
        description="Build the component inventory and allocate bus power by operating mode."
        action={
          <button className="btn primary" onClick={create}>
            <Plus />
            Add component
          </button>
        }
      />
      <Panel title="Operating modes">
        <div className="spread">
          <div className="segment wrap">
            {c.modes.map((x) => (
              <button
                key={x}
                aria-pressed={x === mode}
                onClick={() => setMode(x)}
              >
                {x}
              </button>
            ))}
          </div>
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              const v = modeName.trim();
              if (
                v &&
                !c.modes.includes(v) &&
                update("modes", [...c.modes, v])
              ) {
                setMode(v);
                setModeName("");
              }
            }}
          >
            <input
              aria-label="New operating mode"
              placeholder="Custom mode name"
              value={modeName}
              maxLength={96}
              onChange={(e) => setModeName(e.target.value)}
            />
            <button
              className="btn"
              disabled={!modeName.trim() || c.modes.includes(modeName.trim())}
            >
              <Plus />
              Mode
            </button>
          </form>
        </div>
      </Panel>
      <div className="readouts">
        {[
          ["Average bus power", budget.bus],
          ["Converter losses", budget.loss],
          ["Design load", budget.design],
          ["Coincident peak with reserve", budget.peak],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>
              {fmt(Number(v))} <i>W</i>
            </strong>
          </div>
        ))}
      </div>
      {editing && (
        <Panel
          title={
            c.components.some((r) => r.id === editing.id)
              ? "Edit component"
              : "New component"
          }
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="fields">
              <label className="field">
                Component name
                <input
                  required
                  maxLength={96}
                  value={editing.name}
                  onChange={(e) => edit("name", e.target.value)}
                />
              </label>
              <label className="field">
                Subsystem
                <input
                  required
                  list="subsystems"
                  value={editing.subsystem}
                  maxLength={96}
                  onChange={(e) => edit("subsystem", e.target.value)}
                />
                <datalist id="subsystems">
                  {subsystems.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </datalist>
              </label>
              {(
                [
                  ["quantity", "Quantity", "units"],
                  ["voltage", "Device voltage", "V"],
                  ["current", "Device current", "A"],
                  ["nominal", "Nominal power override", "W/unit"],
                  ["peak", "Peak power override", "W/unit"],
                  ["duty", "Duty cycle", "%"],
                  ["efficiency", "Converter efficiency", "%"],
                ] as const
              ).map(([k, label, unit]) => (
                <Field
                  key={k}
                  label={label}
                  value={editing[k]}
                  unit={unit}
                  optional={k === "nominal" || k === "peak"}
                  integer={k === "quantity"}
                  min={
                    k === "quantity"
                      ? 1
                      : k === "voltage" || k === "efficiency"
                        ? 0.000001
                        : 0
                  }
                  max={
                    k === "quantity"
                      ? 10000
                      : k === "duty" || k === "efficiency"
                        ? 100
                        : 1e8
                  }
                  change={(v) => edit(k, v!)}
                />
              ))}
            </div>
            <fieldset>
              <legend>Active operating modes</legend>
              {c.modes.map((x) => (
                <label className="check-label" key={x}>
                  <input
                    type="checkbox"
                    checked={editing.modes.includes(x)}
                    onChange={(e) =>
                      edit(
                        "modes",
                        e.target.checked
                          ? [...editing.modes, x]
                          : editing.modes.filter((m) => m !== x),
                      )
                    }
                  />
                  {x}
                </label>
              ))}
            </fieldset>
            <div className="actions">
              <button className="btn primary">
                <Save />
                Apply component
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Panel>
      )}
      <Panel
        title="Component inventory"
        subtitle="Edit a component to change its operating modes or per-unit ratings."
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Component",
                  "Subsystem",
                  "Qty",
                  "Modes",
                  "Duty",
                  "Bus load¹",
                  "Actions",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.components.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{row.subsystem}</td>
                  <td>{row.quantity}</td>
                  <td>{row.modes.join(", ")}</td>
                  <td>{fmt(row.duty)}%</td>
                  <td>{fmt(componentPower(row).bus)} W</td>
                  <td>
                    <div className="row-actions">
                      <button
                        aria-label={"Edit " + row.name}
                        className="icon-btn"
                        onClick={() => {
                          setEditing(structuredClone(row));
                          window.scrollTo({ top: 0 });
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={"Delete " + row.name}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Delete " + row.name + " from this mission?",
                            )
                          ) {
                            update(
                              "components",
                              c.components.filter((r) => r.id !== row.id),
                            );
                            if (editing?.id === row.id) setEditing(null);
                          }
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="footnote">
          ¹ Average input power when the component is active in a mode. Blank
          power overrides use voltage × current and the resulting nominal rating
          for peak.
        </p>
        <Calculation>
          <p>
            Pᵢ = quantity × per-unit nominal W × duty / converter efficiency.
          </p>
          <p>
            {mode} bus power ={" "}
            {budget.rows.map((r) => fmt(r.bus)).join(" + ") || "0"} ={" "}
            {fmt(budget.bus)} W.
          </p>
          <p>
            Design load = {fmt(budget.bus)} × (1 + {fmt(c.mission.margin)}%) ={" "}
            {fmt(budget.design)} W.
          </p>
        </Calculation>
      </Panel>
    </>
  );
}
